import { ValueObject } from '../../../../shared/ddd/value-object'
import { OfficialFunctionTypeEnum } from '../../../types/official-function-type.enum'

export class OfficialFunctionType extends ValueObject {
  private _name: OfficialFunctionTypeEnum

  constructor(name: string) {
    super()
    switch (name) {
      case OfficialFunctionTypeEnum.DJ:
        this._name = OfficialFunctionTypeEnum.DJ
        break
      case OfficialFunctionTypeEnum.MC:
        this._name = OfficialFunctionTypeEnum.MC
        break
      case OfficialFunctionTypeEnum.JUDGE:
        this._name = OfficialFunctionTypeEnum.JUDGE
        break
      case OfficialFunctionTypeEnum.CHAIR:
        this._name = OfficialFunctionTypeEnum.CHAIR
        break
      case OfficialFunctionTypeEnum.HEAD_JUDGE:
        this._name = OfficialFunctionTypeEnum.HEAD_JUDGE
        break
      default:
        throw new Error('Invalid official function type')
    }
  }

  get name() {
    return this._name
  }
}
