import { ValueObject } from '../../../../shared/ddd/value-object'
import { IntroductionTypeEnum } from '../../../types/introduction-type.enum'

export class IntroductionType extends ValueObject {
  private _name: IntroductionTypeEnum

  constructor(name: string) {
    switch (name) {
      case IntroductionTypeEnum.SEASON:
        super()
        this._name = IntroductionTypeEnum.SEASON
        break
      case IntroductionTypeEnum.MATCH:
        super()
        this._name = IntroductionTypeEnum.MATCH
        break
      case IntroductionTypeEnum.OFFICIAL:
        super()
        this._name = IntroductionTypeEnum.OFFICIAL
        break
      default:
        throw new Error('Invalid event type')
    }
  }

  get name(): IntroductionTypeEnum {
    return this._name
  }
}
