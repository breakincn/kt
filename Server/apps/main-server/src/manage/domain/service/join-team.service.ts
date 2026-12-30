import { TeamMember } from '../model/team-member.entity'
import { Team } from '../model/team.entity'
import { TeamMemberRepo } from '../port/team-member.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class JoinTeamService {
  constructor(@Inject(TeamMemberRepo) private readonly teamMemberRepo: TeamMemberRepo) {}

  public async couldJoin(team: Team, member: TeamMember, inviteCode: string) {
    const invite = team.invite
    if (!(invite?.code === inviteCode && invite?.isNotExpired())) {
      throw new Error('邀请链接无效')
    }
    const isMemberExistsInTeam = await this.isMemberExistsInTeam(team, member)
    if (isMemberExistsInTeam) {
      throw new Error('已经是团队成员')
    }
    return true
  }

  private async isMemberExistsInTeam(team: Team, member: TeamMember) {
    return await this.teamMemberRepo.isMemberExistsInTeam(team, member)
  }
}
