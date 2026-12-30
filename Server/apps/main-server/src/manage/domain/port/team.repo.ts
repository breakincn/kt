import { Team } from '../model/team.entity'

export const TeamRepo = Symbol('TeamRepo')
export interface TeamRepo {
  save(team: Team): Promise<void>
  getTeamById(teamId: string): Promise<Team | undefined>
  getTeamByIdAndOwnerId(teamId: string, ownerId: string): Promise<Team | undefined>
}
