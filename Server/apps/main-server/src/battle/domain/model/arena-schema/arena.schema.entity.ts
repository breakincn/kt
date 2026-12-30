import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../../shared/ddd/value-objects/text.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class ArenaSchema extends AggregateRoot {
  private _id: ID
  private _name: Text
  private _matchId: ID
  private _referees: ID[][]

  constructor(id: ID, name: Text, matchId: ID, referees: ID[][]) {
    super()
    this._id = id
    this._name = name
    this._matchId = matchId
    this._referees = referees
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

  get matchId(): ID {
    return this._matchId
  }

  get referees(): ID[][] {
    return this._referees
  }

  set referees(referees: ID[][]) {
    this._referees = referees
  }
}
