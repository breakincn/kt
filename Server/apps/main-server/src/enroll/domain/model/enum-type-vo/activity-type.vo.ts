import { ValueObject } from '../../../../shared/ddd/value-object'
import { ActivityTypeEnum } from '../../../types/activity-type.enum'

export class ActivityType extends ValueObject {
  private _name: ActivityTypeEnum

  constructor(name: string) {
    switch (name) {
      case ActivityTypeEnum.REGISTRATION_ACTIVITY:
        super()
        this._name = ActivityTypeEnum.REGISTRATION_ACTIVITY
        break
      case ActivityTypeEnum.CHECK_IN_ACTIVITY:
        super()
        this._name = ActivityTypeEnum.CHECK_IN_ACTIVITY
        break
      default:
        throw new Error('ActivityType 枚举值错误')
    }
  }

  get name(): ActivityTypeEnum {
    return this._name
  }
}
