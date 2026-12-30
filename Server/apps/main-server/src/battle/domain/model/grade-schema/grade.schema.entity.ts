import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../../shared/ddd/value-objects/text.vo'
import { Dimension } from './dimension.vo'
import { GradeType } from './grade-type.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class GradeSchema extends AggregateRoot {
  private _id: ID
  private _name: Text
  private _type: GradeType
  private _dimensions: Dimension[]
  private _tenantId: ID

  constructor(id: ID, name: Text, type: GradeType, dimensions: Dimension[], tenantId: ID) {
    super()
    this._id = id
    this._name = name
    this._type = type
    this._dimensions = dimensions
    this._tenantId = tenantId
    this.validate()
  }

  get id(): ID {
    return this._id
  }

  get name(): Text {
    return this._name
  }

  set name(name: Text) {
    this._name = name
  }

  get type(): GradeType {
    return this._type
  }

  set type(type: GradeType) {
    this._type = type
  }

  get dimensions(): Dimension[] {
    return this._dimensions
  }

  set dimensions(dimensions: Dimension[]) {
    this._dimensions = dimensions
    this.validate()
  }

  get tenantId(): ID {
    return this._tenantId
  }

  private validate() {
    if (this._dimensions.length === 0 || this._dimensions.length > 5) throw new Error('Invalid grade dimensions')
    const total = this._dimensions.reduce((a, b) => a + b.value, 0)
    if (total !== 100) throw new Error('Invalid grade dimensions')
  }
}
