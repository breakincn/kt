import {
  UploadImageReadFailedException,
  UploadImageSourceNotAllowedException,
  UploadStorageFailedException
} from '../../../shared/exception/exceptions'
import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@kaitiao-breaking/config'
import Axios from 'axios'
import COS from 'cos-nodejs-sdk-v5'
import { randomUUID } from 'crypto'

// 云托管「开放接口服务」：容器内免鉴权调用，用 http 即可
const OPEN_API_BASE = 'http://api.weixin.qq.com'
const OPEN_API_TIMEOUT = 5000
// 临时密钥提前 60 秒视为过期，避免上传过程中失效
const CREDENTIAL_SAFE_MARGIN_MS = 60 * 1000
// 代理读取图片的上限与超时：历史图片可能大于 1MB 上传限制，留足余量但不能变成下载通道
const MAX_PROXY_IMAGE_BYTES = 20 * 1024 * 1024
const PROXY_READ_TIMEOUT_MS = 10000
// 各阶段硬超时：必须让服务端在 Web 后台 30 秒超时之前给出明确错误，
// 否则容器连不上存储时请求会一直挂着，前端只能看到「无法连接后端服务」
const STAGE_TIMEOUT_MS = {
  metaId: 5000,
  putObject: 15000,
  verify: 3000
}

export type UploadImageProps = {
  buffer: Buffer
  mimeType: string
  extension: string
  folder: string
}

export type UploadedImage = {
  key: string
  url: string
}

type TempCredential = {
  tmpSecretId: string
  tmpSecretKey: string
  token: string
  startTime: number
  expiredTime: number
}

/**
 * 微信云托管对象存储（底层为腾讯云 COS）上传。
 *
 * 流程遵循官方文档「COS-SDK 服务端使用」：
 * 1. 容器内 GET /_/cos/getauth 取临时密钥；
 * 2. POST /_/cos/metaid/encode 取文件元数据，写入 x-cos-meta-fileid，否则小程序端无法访问；
 * 3. cos.putObject 上传，返回 tcb.qcloud.la 形式的访问链接（权限由云托管控制台「存储权限」管控）。
 */
@Injectable()
export class CosStorageService {
  private readonly logger = new Logger(CosStorageService.name)
  private cos: COS | null = null
  private cachedCredential: TempCredential | null = null

  constructor(private readonly configService: ConfigService) {}

  public async uploadImage(props: UploadImageProps): Promise<UploadedImage> {
    const key = this.buildKey(props.folder, props.extension)
    try {
      this.logger.log(`开始上传图片 key=${key} size=${props.buffer.length} type=${props.mimeType}`)
      const metaId = await this.runStage('获取文件元数据', this.encodeMetaId(key), STAGE_TIMEOUT_MS.metaId)
      await this.runStage(
        '写入对象存储',
        this.putObject({
          key,
          body: props.buffer,
          mimeType: props.mimeType,
          metaId
        }),
        STAGE_TIMEOUT_MS.putObject
      )
      const url = `${this.publicBaseUrl}/${key}`
      await this.runStage('公开链接自检', this.verifyPublicReadable(url), STAGE_TIMEOUT_MS.verify)
      return { key, url }
    } catch (error) {
      // 真实原因只进日志，接口只回业务错误码
      this.logger.error(`对象存储上传失败 key=${key}`, error instanceof Error ? error.stack : String(error))
      throw new UploadStorageFailedException()
    }
  }

  /**
   * 代理读取对象存储里的图片，供 Web 后台在浏览器内裁剪。
   * 对象存储域名不返回 CORS 头，前端无法直接读像素，只能由服务端代读后回传。
   * 只放行当前环境的对象存储域名，避免变成任意外部地址的开放代理。
   */
  public async readPublicImage(url: string): Promise<{ buffer: Buffer; mimeType: string }> {
    const target = this.resolveAllowedImageUrl(url)
    try {
      const response = await Axios.get(target, {
        responseType: 'arraybuffer',
        timeout: PROXY_READ_TIMEOUT_MS,
        // 不跟随跳转：白名单外的 30x 目标不能借存储域名绕过校验
        maxRedirects: 0,
        maxContentLength: MAX_PROXY_IMAGE_BYTES,
        maxBodyLength: MAX_PROXY_IMAGE_BYTES
      })
      const mimeType = String(response.headers?.['content-type'] ?? '')
      if (!mimeType.startsWith('image/')) {
        this.logger.error(`代理读取到的不是图片 type=${mimeType} url=${target}`)
        throw new UploadImageReadFailedException()
      }
      return { buffer: Buffer.from(response.data as ArrayBuffer), mimeType }
    } catch (error) {
      if (error instanceof UploadImageReadFailedException) throw error
      this.logger.error(`代理读取图片失败 url=${target}`, error instanceof Error ? error.stack : String(error))
      throw new UploadImageReadFailedException()
    }
  }

  private resolveAllowedImageUrl(raw: string): string {
    let parsed: URL
    try {
      parsed = new URL(raw)
    } catch {
      throw new UploadImageSourceNotAllowedException()
    }
    if (parsed.protocol !== 'https:' || parsed.host !== this.allowedImageHost) {
      throw new UploadImageSourceNotAllowedException()
    }
    return parsed.toString()
  }

  /** 给每个阶段加硬超时并记录耗时，便于从日志定位卡在哪一步 */
  private async runStage<T>(stage: string, promise: Promise<T>, timeoutMs: number): Promise<T> {
    const startedAt = Date.now()
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const result = await Promise.race([
        promise,
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => reject(new Error(`阶段「${stage}」超时（${timeoutMs}ms）`)), timeoutMs)
        })
      ])
      this.logger.log(`上传阶段「${stage}」完成，耗时 ${Date.now() - startedAt}ms`)
      return result
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  private get bucket(): string {
    return (this.configService.get('cos.bucket') as string) || ''
  }

  private get region(): string {
    return (this.configService.get('cos.region') as string) || 'ap-shanghai'
  }

  private get publicBaseUrl(): string {
    const configured = (this.configService.get('cos.publicBaseUrl') as string) || ''
    if (configured) return configured.replace(/\/+$/, '')
    return `https://${this.bucket}.tcb.qcloud.la`
  }

  /** 代理读取允许的唯一主机；配置异常时返回空串，任何地址都会被拒绝 */
  private get allowedImageHost(): string {
    try {
      return new URL(this.publicBaseUrl).host
    } catch {
      return ''
    }
  }

  private buildKey(folder: string, extension: string): string {
    const now = new Date()
    const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`
    const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '') || 'misc'
    return `web-admin/${safeFolder}/${yearMonth}/${randomUUID()}.${extension}`
  }

  private getCos(): COS {
    if (this.cos) return this.cos
    if (!this.bucket) throw new Error('未配置 cos.bucket，无法上传')
    this.cos = new COS({
      getAuthorization: (_options: COS.GetAuthorizationOptions, callback: (params: COS.GetAuthorizationCallbackParams) => void) => {
        this.getTempCredential()
          .then((credential) => {
            const params: COS.Credentials = {
              TmpSecretId: credential.tmpSecretId,
              TmpSecretKey: credential.tmpSecretKey,
              SecurityToken: credential.token,
              StartTime: credential.startTime,
              ExpiredTime: credential.expiredTime
            }
            callback(params)
          })
          .catch((error) => {
            // SDK 的回调类型没有错误分支，出错时传空凭证让本次请求以鉴权失败结束，真实原因已记日志
            this.logger.error('获取对象存储临时密钥失败', error instanceof Error ? error.stack : String(error))
            callback({ TmpSecretId: '', TmpSecretKey: '', StartTime: 0, ExpiredTime: 0 })
          })
      }
    })
    return this.cos
  }

  private async getTempCredential(): Promise<TempCredential> {
    const cached = this.cachedCredential
    if (cached && cached.expiredTime * 1000 - CREDENTIAL_SAFE_MARGIN_MS > Date.now()) {
      return cached
    }

    const { data } = await Axios.get(`${OPEN_API_BASE}/_/cos/getauth`, { timeout: OPEN_API_TIMEOUT })
    // 文档返回大写字段，部分环境包一层 credentials，两种都兼容
    const raw = (data?.credentials ?? data) as Record<string, any>
    const tmpSecretId = raw.TmpSecretId ?? raw.tmpSecretId
    const tmpSecretKey = raw.TmpSecretKey ?? raw.tmpSecretKey
    const token = raw.Token ?? raw.SecurityToken ?? raw.sessionToken
    const expiredTime = Number(raw.ExpiredTime ?? raw.expiredTime)
    if (!tmpSecretId || !tmpSecretKey || !token || !expiredTime) {
      // 未授权时接口会返回 errcode/errmsg，这里原样带进日志便于定位（不含密钥）
      throw new Error(`/_/cos/getauth 返回异常: ${JSON.stringify(data)}`)
    }
    this.logger.log(`已获取对象存储临时密钥，失效时间戳=${expiredTime}`)

    const credential: TempCredential = {
      tmpSecretId,
      tmpSecretKey,
      token,
      startTime: Math.floor(Date.now() / 1000),
      expiredTime
    }
    this.cachedCredential = credential
    return credential
  }

  private async encodeMetaId(key: string): Promise<string> {
    const { data } = await Axios.post(
      `${OPEN_API_BASE}/_/cos/metaid/encode`,
      {
        // Web 后台是账号密码登录的租户管理员，没有 openid；官方文档说明管理端可传空字符串
        openid: '',
        bucket: this.bucket,
        // 必须与 putObject 的 Key 完全一致（官方示例两者用同一个 cloudpath），
        // 元数据与真实路径不符时会被云托管按「未知」处理，小程序端可能读不到
        paths: [key]
      },
      { timeout: OPEN_API_TIMEOUT, headers: { 'content-type': 'application/json' } }
    )
    const metaId = data?.respdata?.x_cos_meta_field_strs?.[0]
    if (!metaId) {
      throw new Error(`/_/cos/metaid/encode 返回异常: ${JSON.stringify(data)}`)
    }
    return metaId
  }

  /**
   * 上传后自检：用公开链接拉一次文件头，确认「存储权限」允许所有用户可读。
   * 读不到只记警告日志、不阻断上传——权限改动有 1~3 分钟生效期，且失败原因需要看日志定位。
   */
  private async verifyPublicReadable(url: string): Promise<void> {
    try {
      const response = await Axios.get(url, {
        timeout: STAGE_TIMEOUT_MS.verify,
        responseType: 'stream',
        headers: { Range: 'bytes=0-0' }
      })
      response.data?.destroy?.()
      if (response.status >= 200 && response.status < 300) return
      this.logger.warn(`上传成功但公开链接不可读 status=${response.status} url=${url}`)
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response?.status
      this.logger.warn(`上传成功但公开链接不可读 status=${status ?? 'unknown'} url=${url}`)
    }
  }

  private putObject(params: { key: string; body: Buffer; mimeType: string; metaId: string }): Promise<void> {
    const cos = this.getCos()
    return new Promise((resolve, reject) => {
      cos.putObject(
        {
          Bucket: this.bucket,
          Region: this.region,
          Key: params.key,
          StorageClass: 'STANDARD',
          Body: params.body,
          ContentLength: params.body.length,
          ContentType: params.mimeType,
          Headers: { 'x-cos-meta-fileid': params.metaId }
        },
        (error: unknown, data: { statusCode?: number } | undefined) => {
          if (error) return reject(error)
          if (data?.statusCode !== 200) return reject(new Error(`putObject statusCode=${data?.statusCode}`))
          resolve()
        }
      )
    })
  }
}
