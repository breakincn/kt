import { ValueObject } from '../../../../shared/ddd/value-object'
import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../../shared/ddd/value-objects/text.vo'

export class ArenaSchema extends ValueObject {
  private _name: Text
  private _referees: ID[][]

  constructor(name: Text, referees: ID[][]) {
    super()
    this._name = name
    this._referees = referees
  }

  get name(): Text {
    return this._name
  }

  get referees(): ID[][] {
    return this._referees
  }
}
