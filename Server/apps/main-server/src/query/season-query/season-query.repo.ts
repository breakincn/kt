import { Paginate } from '../../shared/paginate/paginate'
import { PageResult } from '../../shared/paginate/paginate-kysely-helper'
import { SeasonQuery } from '../query-type'

export const SeasonQueryRepo = Symbol('SeasonQueryRepo')
export interface SeasonQueryRepo {
  getSeasons(
    queryObject: { nameLike?: string; tenantId?: string },
    paginateObject: Paginate
  ): Promise<PageResult<SeasonQuery>>
  getSeasonById(seasonId: string): Promise<SeasonQuery | undefined>
}
