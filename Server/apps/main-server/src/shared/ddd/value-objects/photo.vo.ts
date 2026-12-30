import { ValueObject } from '../value-object'

export class Photo extends ValueObject {
  static HOST = 'https://thunderbolt-test-1324281665.cos.ap-nanjing.myqcloud.com'
  static URL_REG = /^(([^:/?#]+):)?(\/\/([^/?#]*))?([^?#]*)(\\?([^#]*))?(#(.*))?/
  private _url: string
  constructor(fullUrl: string) {
    super()
    this._url = Photo.getPathFrom(fullUrl)
  }

  get fullUrl(): string {
    return `${Photo.HOST}${this._url}`
  }

  get path(): string {
    return this._url
  }

  static fullUrl(urlOrPath: string): string {
    return `${Photo.HOST}${Photo.getPathFrom(urlOrPath)}`
  }

  private static getPathFrom(fullUrl: string): string {
    const matches = fullUrl.match(Photo.URL_REG)
    if (matches) {
      return matches[5]
    } else {
      throw new Error('Invalid photo url')
    }
  }
}
