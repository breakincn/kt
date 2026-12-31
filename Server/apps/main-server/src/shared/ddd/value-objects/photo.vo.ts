import { ValueObject } from '../value-object'

const ABSOLUTE_HTTP_URL_REG = /^https?:\/\//i

export class Photo extends ValueObject {
  /**
   * 历史数据只存路径（没有域名），读取时仍用这个旧域名补全。
   * 新上传拿到的是完整链接，会原样保留，不再经过这里。
   */
  static HOST = 'https://thunderbolt-test-1324281665.cos.ap-nanjing.myqcloud.com'
  /**
   * Web 后台上传的对象存储路径前缀。命中该前缀的历史路径改用当前环境的对象存储域名补全
   * （启动时由 main.ts 用配置 cos.publicBaseUrl 赋值），否则会指向早已不存在的测试桶。
   */
  static WEB_ADMIN_PATH_PREFIX = '/web-admin/'
  static webAdminHost = ''
  static URL_REG = /^(([^:/?#]+):)?(\/\/([^/?#]*))?([^?#]*)(\?([^#]*))?(#(.*))?/
  private _url: string
  constructor(urlOrPath: string) {
    super()
    this._url = Photo.normalize(urlOrPath)
  }

  get fullUrl(): string {
    return Photo.fullUrl(this._url)
  }

  /**
   * 持久化用：完整 http(s) 链接原样保存。
   * 旧实现在这里把域名剥掉、读取时再套回固定域名，会让新上传的图片指向错误的桶。
   */
  get path(): string {
    return this._url
  }

  static fullUrl(urlOrPath: string): string {
    const value = Photo.normalize(urlOrPath)
    if (ABSOLUTE_HTTP_URL_REG.test(value)) return value
    if (Photo.webAdminHost && value.startsWith(Photo.WEB_ADMIN_PATH_PREFIX)) {
      return `${Photo.webAdminHost}${value}`
    }
    return `${Photo.HOST}${value}`
  }

  private static normalize(urlOrPath: string): string {
    const value = typeof urlOrPath === 'string' ? urlOrPath.trim() : ''
    if (!value) return ''
    // 完整链接原样保留，不能再剥域名
    if (ABSOLUTE_HTTP_URL_REG.test(value)) return value
    const matches = value.match(Photo.URL_REG)
    const path = matches?.[5] ?? ''
    if (!path) return ''
    // 历史路径可能没有前导斜杠，补上才能和域名正确拼接
    return path.startsWith('/') ? path : `/${path}`
  }
}
