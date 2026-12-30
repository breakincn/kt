import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Battle } from '../model/battle/battle.entity'
import { GroupMember } from '../model/group/group-member.entity'
import { Group } from '../model/group/group.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class GroupFactory {
  constructor() {}

  public static create(params: {
    id: string
    index: number
    phaseId: string
    members: GroupMember[]
    battles: Battle[]
  }) {
    return new Group(new ID(params.id), params.index, new ID(params.phaseId), params.members, params.battles)
  }
}
