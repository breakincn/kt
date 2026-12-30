import { TeamMember } from '../model/team-member.entity'
import { Team } from '../model/team.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class RemoveMemberService {
  constructor() {}

  public async couldRemove(team: Team, member: TeamMember) {
    if (member.teamId.value !== team.id.value) {
      throw new Error('成员不属于该团队')
    }
    if (member.isOwner) {
      throw new Error('不能移除团队拥有者')
    }
    return true
  }
}
