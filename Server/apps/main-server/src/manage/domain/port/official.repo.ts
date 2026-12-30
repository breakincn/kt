import { Official } from '../model/official.entity'

export const OfficialRepo = Symbol('OfficialRepo')

export interface OfficialRepo {
  save(official: Official): Promise<void>
  delete(official: Official): Promise<void>
  getOfficialById(officialId: string): Promise<Official | undefined>
  getOfficialsByIds(officialIds: string[]): Promise<Official[]>
  getOfficialByIdAndTenantId(officialId: string, tenantId: string): Promise<Official | undefined>
  getOfficialsByMatchId(matchId: string): Promise<Official[]>
}
