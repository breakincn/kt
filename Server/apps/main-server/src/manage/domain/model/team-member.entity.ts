import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class TeamMember extends AggregateRoot {
  private _id: ID
  private _teamId: ID
  private _athleteId: ID
  private _userId: ID
  private _isOwner: boolean

  constructor(props: { id: ID; teamId: ID; athleteId: ID; userId: ID; isOwner: boolean }) {
    super()
    this._id = props.id
    this._teamId = props.teamId
    this._athleteId = props.athleteId
    this._userId = props.userId
    this._isOwner = props.isOwner
  }

  get id(): ID {
    return this._id
  }

  get teamId(): ID {
    return this._teamId
  }

  get athleteId(): ID {
    return this._athleteId
  }

  get userId(): ID {
    return this._userId
  }

  get isOwner(): boolean {
    return this._isOwner
  }
}
