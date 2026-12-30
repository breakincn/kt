import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../../shared/ddd/value-objects/text.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Board extends AggregateRoot {
  private _id: ID
  private _name: Text
  private _code: Text
  private _arenaId: ID

  constructor(id: ID, name: Text, code: Text, arenaId: ID) {
    super()
    this._id = id
    this._name = name
    this._code = code
    this._arenaId = arenaId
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

  get code(): Text {
    return this._code
  }

  get arenaId(): ID {
    return this._arenaId
  }
}
