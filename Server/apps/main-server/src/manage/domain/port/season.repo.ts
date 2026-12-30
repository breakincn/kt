import { Season } from '../model/season.entity'

export interface SeasonRepo {
  save(season: Season): Promise<void>
  delete(season: Season): Promise<void>
  isNameDup(name: string): Promise<boolean>
  getSeasonById(seasonId: string): Promise<Season | undefined>
  getSeasonByIdAndTenantId(seasonId: string, tenantId: string): Promise<Season | undefined>
}

export const SeasonRepo = Symbol('SeasonRepo')
