import { ValueObject } from '../../../../shared/ddd/value-object'
import { ArenaStatusEnum } from '../../../type/arena-status.enum'

export class ArenaStatus extends ValueObject {
  private _name: ArenaStatusEnum

  constructor(name: string) {
    super()
    switch (name) {
      case ArenaStatusEnum.FREE:
        this._name = ArenaStatusEnum.FREE
        break
      case ArenaStatusEnum.READY:
        this._name = ArenaStatusEnum.READY
        break
      case ArenaStatusEnum.BUSY:
        this._name = ArenaStatusEnum.BUSY
        break
      default:
        throw new Error('Invalid arena status')
    }
  }

  get name(): ArenaStatusEnum {
    return this._name
  }
}
