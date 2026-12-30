import { HttpService } from '@nestjs/axios'
import { Injectable } from '@nestjs/common'
import { ConfigService } from '@thunderbolt-breaking/config'

type Code2SessionResponse = {
  openid?: string
  session_key?: string
  unionid?: string
  errcode?: number
  errmsg?: string
}

@Injectable()
export class WechatService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService
  ) {}

  private isCertificateError(error: unknown): boolean {
    const err = error as { code?: string; message?: string; cause?: { code?: string; message?: string } }
    const text = [err?.code, err?.message, err?.cause?.code, err?.cause?.message].filter(Boolean).join(' ')
    return /self[\s-]?signed|CERT_|UNABLE_TO_VERIFY_LEAF_SIGNATURE|unable to verify the first certificate|certificate/i.test(text)
  }

  private async requestCode2Session(baseUrl: string, params: Record<string, string>): Promise<Code2SessionResponse> {
    const { data } = await this.httpService.axiosRef.get<Code2SessionResponse>(`${baseUrl}/sns/jscode2session`, {
      params,
      timeout: 10000
    })
    return data
  }

  public async code2Session(code: string) {
    const appid = this.configService.get<string>('wechat.appid') || process.env.WECHAT_APPID
    const secret = this.configService.get<string>('wechat.secret') || process.env.WECHAT_APPSECRET
    if (!appid || !secret) {
      throw new Error('微信小程序 appid/secret 未配置，请设置环境变量 WECHAT_APPID 与 WECHAT_APPSECRET')
    }

    // 可通过 WECHAT_API_BASE 覆盖（默认微信官方地址）；
    // 微信云托管开启「开放接口服务」后，容器内建议走 http 私有链路（官方推荐，避免自签名证书问题）
    const base = (process.env.WECHAT_API_BASE || 'https://api.weixin.qq.com').replace(/\/+$/, '')
    const params = {
      appid,
      secret,
      js_code: code,
      grant_type: 'authorization_code'
    }

    let data: Code2SessionResponse
    try {
      data = await this.requestCode2Session(base, params)
    } catch (error) {
      // 云托管容器内 HTTPS 访问 api.weixin.qq.com 时，私有代理证书是自签名的，Node 默认不信任；
      // 开启「开放接口服务」后，改走 http 即可由容器内代理接管，无需校验证书。
      if (this.isCertificateError(error) && base.startsWith('https://')) {
        try {
          data = await this.requestCode2Session(base.replace(/^https:\/\//, 'http://'), params)
        } catch (httpError) {
          const reason = (httpError as Error)?.message || '请求微信接口失败'
          throw new Error(`微信登录失败：${reason}`)
        }
      } else {
        const reason = (error as Error)?.message || '请求微信接口失败'
        throw new Error(`微信登录失败：${reason}`)
      }
    }

    if (data.errcode || !data.openid || !data.session_key) {
      throw new Error(`微信登录失败：${data.errmsg || 'code2Session 未返回 openid'}（errcode ${data.errcode ?? 'unknown'}）`)
    }

    return {
      openId: data.openid,
      sessionKey: data.session_key,
      unionId: data.unionid ?? null
    }
  }
}
