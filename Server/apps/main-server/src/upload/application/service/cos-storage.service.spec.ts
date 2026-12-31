import { CosStorageService } from './cos-storage.service'
import { ConfigService } from '@thunderbolt-breaking/config'
import Axios from 'axios'
import COS from 'cos-nodejs-sdk-v5'

jest.mock('axios')
jest.mock('cos-nodejs-sdk-v5')

const BUCKET = '7072-prod-d2gwgztbm4482bb16-1581236465'
const PUBLIC_BASE = `https://${BUCKET}.tcb.qcloud.la`

const mockedAxios = Axios as unknown as { get: jest.Mock; post: jest.Mock }
const MockedCOS = COS as unknown as jest.Mock

const buildService = (): CosStorageService => {
  const configService = {
    get: (path: string) => {
      if (path === 'cos.bucket') return BUCKET
      if (path === 'cos.region') return 'ap-shanghai'
      if (path === 'cos.publicBaseUrl') return PUBLIC_BASE
      return undefined
    }
  } as unknown as ConfigService
  return new CosStorageService(configService)
}

const mockOpenApi = () => {
  mockedAxios.get.mockImplementation((url: string) => {
    if (url.endsWith('/_/cos/getauth')) {
      return Promise.resolve({
        data: { TmpSecretId: 'id', TmpSecretKey: 'key', Token: 'token', ExpiredTime: Math.floor(Date.now() / 1000) + 1800 }
      })
    }
    // 公开链接可读性自检
    return Promise.resolve({ status: 206, data: { destroy: jest.fn() } })
  })
  mockedAxios.post.mockResolvedValue({
    data: { errcode: 0, errmsg: 'ok', respdata: { x_cos_meta_field_strs: ['meta-1'] } }
  })
}

describe('CosStorageService', () => {
  let putObject: jest.Mock

  beforeEach(() => {
    jest.clearAllMocks()
    putObject = jest.fn((_params: unknown, callback: (error: unknown, data: { statusCode: number }) => void) => {
      callback(null, { statusCode: 200 })
    })
    MockedCOS.mockImplementation(() => ({ putObject }))
    mockOpenApi()
  })

  it('元数据签名的 paths 与 putObject 的 Key 完全一致', async () => {
    const service = buildService()

    const result = await service.uploadImage({ buffer: Buffer.from('x'), mimeType: 'image/png', extension: 'png', folder: 'T1' })

    const encodeBody = mockedAxios.post.mock.calls[0][1]
    const putParams = putObject.mock.calls[0][0]
    expect(encodeBody.paths).toEqual([putParams.Key])
    expect(encodeBody.openid).toBe('')
    expect(encodeBody.bucket).toBe(BUCKET)
    expect(putParams.Headers).toEqual({ 'x-cos-meta-fileid': 'meta-1' })
    expect(result.url).toBe(`${PUBLIC_BASE}/${result.key}`)
    expect(result.key.startsWith('web-admin/T1/')).toBe(true)
  })

  it('公开链接不可读时只记警告，不阻断上传', async () => {
    mockedAxios.get.mockImplementation((url: string) => {
      if (url.endsWith('/_/cos/getauth')) {
        return Promise.resolve({
          data: { TmpSecretId: 'id', TmpSecretKey: 'key', Token: 'token', ExpiredTime: Math.floor(Date.now() / 1000) + 1800 }
        })
      }
      return Promise.reject({ response: { status: 403 } })
    })
    const service = buildService()

    await expect(
      service.uploadImage({ buffer: Buffer.from('x'), mimeType: 'image/png', extension: 'png', folder: 'T1' })
    ).resolves.toHaveProperty('url')
  })

  it('存储写入失败时抛业务异常，不泄露底层错误', async () => {
    putObject.mockImplementation((_params: unknown, callback: (error: unknown) => void) => {
      callback(new Error('AccessDenied'))
    })
    const service = buildService()

    await expect(
      service.uploadImage({ buffer: Buffer.from('x'), mimeType: 'image/png', extension: 'png', folder: 'T1' })
    ).rejects.toMatchObject({ messageKey: 'error.UPLOAD_STORAGE_FAILED' })
  })
})
