import { OfficialQuery } from '../query-type'

export const OfficialQueryRepo = Symbol('OfficialQueryRepo')
export interface OfficialQueryRepo {
  getOfficialsOfMatch(matchId: string): Promise<(OfficialQuery & { loginCode: string | null })[]>
}
