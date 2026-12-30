import { TeamMember } from '../model/team-member.entity'
import { Team } from '../model/team.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class QuitTeamService {
  constructor() {}

  public async couldQuit(member: TeamMember, team: Team) {
    if (member.teamId.value !== team.id.value) {
      throw new Error('成员不属于该团队')
    }
    if (member.isOwner) {
      throw new Error('不能退出团队拥有者')
    }
    return true
  }
}
