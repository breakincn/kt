import { ValueObject } from '../../../../shared/ddd/value-object'
import { ApplicationStateEnum } from '../../../types/application-state.enum'

export class ApplicationState extends ValueObject {
  private _name: ApplicationStateEnum

  constructor(state: string) {
    switch (state) {
      case ApplicationStateEnum.PENDING:
        super()
        this._name = ApplicationStateEnum.PENDING
        break
      case ApplicationStateEnum.APPROVED:
        super()
        this._name = ApplicationStateEnum.APPROVED
        break
      case ApplicationStateEnum.REJECTED:
        super()
        this._name = ApplicationStateEnum.REJECTED
        break
      case ApplicationStateEnum.NO_SHOW:
        super()
        this._name = ApplicationStateEnum.NO_SHOW
        break
      case ApplicationStateEnum.CHECKED_IN:
        super()
        this._name = ApplicationStateEnum.CHECKED_IN
        break
      default:
        throw new Error('ApprovalState 枚举值错误')
    }
  }

  get name(): ApplicationStateEnum {
    return this._name
  }
}
