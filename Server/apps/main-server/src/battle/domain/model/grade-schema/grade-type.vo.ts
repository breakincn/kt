import { ValueObject } from '../../../../shared/ddd/value-object'
import { GradeTypeEnum } from '../../../type/grade-type.enum'

export class GradeType extends ValueObject {
  private _name: GradeTypeEnum

  constructor(name: string) {
    super()
    switch (name) {
      case GradeTypeEnum.PERCENTAGE:
        this._name = GradeTypeEnum.PERCENTAGE
        break
      case GradeTypeEnum.VOTE:
        this._name = GradeTypeEnum.VOTE
        break
      default:
        throw new Error('Invalid dimension type')
    }
  }

  get name(): GradeTypeEnum {
    return this._name
  }
}
