import { ValueObject } from '../../../../shared/ddd/value-object'
import { MatchStatusEnum } from '../../../types/match-status.enum'

export class MatchStatus extends ValueObject {
  private _name: MatchStatusEnum

  constructor(name: string) {
    super()
    switch (name) {
      case MatchStatusEnum.NEW:
        this._name = MatchStatusEnum.NEW
        break
      case MatchStatusEnum.RUNNING:
        this._name = MatchStatusEnum.RUNNING
        break
      case MatchStatusEnum.FINISHED:
        this._name = MatchStatusEnum.FINISHED
        break
      default:
        throw new Error('Invalid status')
    }
  }

  get name(): MatchStatusEnum {
    return this._name
  }
}
