import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { GroupMember } from '../model/group/group-member.entity'
import { Participant } from '../model/participant.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class GroupMemberFactory {
  constructor() {}

  public static create(params: {
    id: string | null
    groupId: string
    participant: Participant
    standing: number | null
    score: number | null
    round: number | null
    vote: number | null
  }) {
    return new GroupMember({
      id: params.id ? new ID(params.id) : ID.generate(),
      groupId: new ID(params.groupId),
      participant: params.participant,
      score: params.score,
      round: params.round,
      vote: params.vote,
      standing: params.standing
    })
  }
}
