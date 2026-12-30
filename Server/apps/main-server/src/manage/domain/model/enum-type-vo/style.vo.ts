import { ValueObject } from '../../../../shared/ddd/value-object'
import { DanceStyleEnum } from '../../../types/dance-style.enum'

export class Style extends ValueObject {
  private _name: DanceStyleEnum

  constructor(name: string) {
    switch (name) {
      case DanceStyleEnum.BREAKING:
        super()
        this._name = DanceStyleEnum.BREAKING
        break
      case DanceStyleEnum.LOCKING:
        super()
        this._name = DanceStyleEnum.LOCKING
        break
      case DanceStyleEnum.POPPING:
        super()
        this._name = DanceStyleEnum.POPPING
        break
      case DanceStyleEnum.ROUTING:
        super()
        this._name = DanceStyleEnum.ROUTING
        break
      default:
        throw new Error('Invalid style')
    }
  }

  get name(): DanceStyleEnum {
    return this._name
  }
}
