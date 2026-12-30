import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Moment extends AggregateRoot {
  private _id: ID
  private _photo: Photo
  private _description: Text | null
  private _matchId: ID
  private _tenantId: ID
  private _createdAt: Date | null

  constructor(props: {
    id: ID
    photo: Photo
    description: Text | null
    matchId: ID
    tenantId: ID
    createdAt: Date | null
  }) {
    super()
    this._id = props.id
    this._photo = props.photo
    this._description = props.description
    this._matchId = props.matchId
    this._tenantId = props.tenantId
    this._createdAt = props.createdAt
  }

  get id() {
    return this._id
  }

  get photo() {
    return this._photo
  }

  get description() {
    return this._description
  }

  get matchId() {
    return this._matchId
  }

  get tenantId() {
    return this._tenantId
  }

  get createdAt() {
    return this._createdAt
  }

  changeDescriptionTo(content: string | null) {
    this._description = content ? new Text(content) : null
  }
}
