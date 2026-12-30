import { ValueObject } from '../../../shared/ddd/value-object'
import { RunningStatusEnum } from '../../type/running-status.enum'

export class RunningStatus extends ValueObject {
  private _name: RunningStatusEnum

  constructor(name: string) {
    super()
    switch (name) {
      case RunningStatusEnum.NEW:
        this._name = RunningStatusEnum.NEW
        break
      case RunningStatusEnum.READY:
        this._name = RunningStatusEnum.READY
        break
      case RunningStatusEnum.RUNNING:
        this._name = RunningStatusEnum.RUNNING
        break
      case RunningStatusEnum.FINISHED:
        this._name = RunningStatusEnum.FINISHED
        break
      default:
        throw new Error('Invalid phase status')
    }
  }

  get name(): RunningStatusEnum {
    return this._name
  }
}
