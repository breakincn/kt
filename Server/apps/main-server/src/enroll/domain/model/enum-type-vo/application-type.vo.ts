import { ValueObject } from '../../../../shared/ddd/value-object'
import { ApplicationTypeEnum } from '../../../types/application-type.enum'

export class ApplicationType extends ValueObject {
  private _name: ApplicationTypeEnum

  constructor(name: string) {
    switch (name) {
      case ApplicationTypeEnum.PERSONAL:
        super()
        this._name = ApplicationTypeEnum.PERSONAL
        break
      case ApplicationTypeEnum.GROUP:
        super()
        this._name = ApplicationTypeEnum.GROUP
        break
      default:
        throw new Error('Invalid event type')
    }
  }

  get name(): ApplicationTypeEnum {
    return this._name
  }
}
