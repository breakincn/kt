import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../../shared/ddd/value-objects/text.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Referee extends AggregateRoot {
  private _id: ID
  private _officialId: ID
  private _index: number
  private _name: Text
  private _avatar: Photo
  private _battleId: ID

  constructor(id: ID, officialId: ID, index: number, name: Text, avatar: Photo, battleId: ID) {
    super()
    this._id = id
    this._officialId = officialId
    this._index = index
    this._name = name
    this._avatar = avatar
    this._battleId = battleId
  }

  get id(): ID {
    return this._id
  }

  get officialId(): ID {
    return this._officialId
  }

  get index(): number {
    return this._index
  }

  get name(): Text {
    return this._name
  }

  get avatar(): Photo {
    return this._avatar
  }

  get battleId(): ID {
    return this._battleId
  }
}
