import { ValueObject } from '../../../shared/ddd/value-object'
import { PlatformType } from '../../types/payload'

export class Platform extends ValueObject {
  private _type: PlatformType
  constructor(typeStr: string) {
    switch (typeStr) {
      case PlatformType.WEB:
        super()
        this._type = PlatformType.WEB
        break
      case PlatformType.MOBILE_APP:
        super()
        this._type = PlatformType.MOBILE_APP
        break
      case PlatformType.WECHAT_MINI_PROGRAM:
        super()
        this._type = PlatformType.WECHAT_MINI_PROGRAM
        break
      default:
        throw new Error('Invalid platform type')
    }
  }

  get type(): PlatformType {
    return this._type
  }
}
