import { TeamMember } from '../model/team-member.entity'
import { Team } from '../model/team.entity'

export const TeamMemberRepo = Symbol('TeamMemberRepo')
export interface TeamMemberRepo {
  save(teamMember: TeamMember): Promise<void>
  delete(teamMember: TeamMember): Promise<void>
  getTeamMemberById(id: string): Promise<TeamMember | undefined>
  getTeamMemberByIdAndUserId(id: string, userId: string): Promise<TeamMember | undefined>
  getTeamMemberByUserIdAndTeamId(userId: string, teamId: string): Promise<TeamMember | undefined>
  isMemberExistsInTeam(team: Team, member: TeamMember): Promise<boolean>
}
