import { Match } from '../model/match.entity'

export interface MatchRepo {
  save(match: Match): Promise<void>
  delete(match: Match): Promise<void>
  getMatchById(id: string): Promise<Match | undefined>
  getMatchByIdAndTenantId(matchId: string, tenantId: string): Promise<Match | undefined>
  getMatchThroughEventId(eventId: string): Promise<Match | undefined>
}

export const MatchRepo = Symbol('MatchRepo')
