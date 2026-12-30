import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Participant } from '../participant.entity'
import { AggregateRoot } from '@nestjs/cqrs'

export class GroupMember extends AggregateRoot {
  private _id: ID
  private _groupId: ID
  private _participant: Participant
  private _standing: number | null
  private _score: number | null
  private _round: number | null
  private _vote: number | null

  constructor(props: {
    id: ID
    groupId: ID
    participant: Participant
    score: number | null
    round: number | null
    vote: number | null
    standing: number | null
  }) {
    super()
    this._id = props.id
    this._groupId = props.groupId
    this._participant = props.participant
    this._score = props.score
    this._round = props.round
    this._vote = props.vote
    this._standing = props.standing
  }

  get id(): ID {
    return this._id
  }

  get groupId(): ID {
    return this._groupId
  }

  get participant(): Participant {
    return this._participant
  }

  get score(): number | null {
    return this._score
  }

  get round(): number | null {
    return this._round
  }

  get vote(): number | null {
    return this._vote
  }

  get standing(): number | null {
    return this._standing
  }
}
