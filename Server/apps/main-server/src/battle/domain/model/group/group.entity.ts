import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Battle } from '../battle/battle.entity'
import { GroupMember } from './group-member.entity'
import { AggregateRoot } from '@nestjs/cqrs'

export class Group extends AggregateRoot {
  private _id: ID
  private _index: number
  private _phaseId: ID
  private _members: GroupMember[]
  private _battles: Battle[]

  constructor(id: ID, index: number, phaseId: ID, members: GroupMember[], battles: Battle[]) {
    super()
    this._id = id
    this._index = index
    this._phaseId = phaseId
    this._members = members
    this._battles = battles
  }

  get id(): ID {
    return this._id
  }

  get index(): number {
    return this._index
  }

  get phaseId(): ID {
    return this._phaseId
  }

  get members(): GroupMember[] {
    return this._members
  }

  get battles(): Battle[] {
    return this._battles
  }

  get sortedMembers(): GroupMember[] {
    if (!this._members.some((m) => m.standing)) throw new Error('Standing is not all set')
    const sortedMembers = this._members.sort((a, b) => a.standing! - b.standing!)
    return sortedMembers
  }
}
