import { GenderEnum } from '../../types/gender.enum'
import { ValueObject } from '../value-object'

export class Gender extends ValueObject {
  private _name: GenderEnum

  constructor(name: string) {
    switch (name) {
      case GenderEnum.MALE:
      case '男':
        super()
        this._name = GenderEnum.MALE
        break
      case GenderEnum.FEMALE:
      case '女':
        super()
        this._name = GenderEnum.FEMALE
        break
      default:
        throw new Error('Sex 枚举值错误')
    }
  }

  get name(): GenderEnum {
    return this._name
  }
}
