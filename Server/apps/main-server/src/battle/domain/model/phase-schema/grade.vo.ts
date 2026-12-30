import { ValueObject } from '../../../../shared/ddd/value-object'
import { Dimension } from '../grade-schema/dimension.vo'
import { GradeType } from '../grade-schema/grade-type.vo'

export class Grade extends ValueObject {
  private _type: GradeType
  private _dimensions: Dimension[]

  constructor(type: GradeType, dimensions: Dimension[]) {
    super()
    this._type = type
    this._dimensions = dimensions
  }

  get type(): GradeType {
    return this._type
  }

  get dimensions(): Dimension[] {
    return this._dimensions
  }
}
