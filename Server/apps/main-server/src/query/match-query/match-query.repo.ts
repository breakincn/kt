import { Paginate } from '../../shared/paginate/paginate'
import { PageResult } from '../../shared/paginate/paginate-kysely-helper'
import { MatchQuery, SeasonQuery } from '../query-type'

export const MatchQueryRepo = Symbol('MatchQueryRepo')
export interface MatchQueryRepo {
  getMatches(
    queryObject: {
      tenantId?: string
      seasonId?: string
      nameLike?: string
      startFrom?: Date
      endAt?: Date
    },
    paginateObject: Paginate
  ): Promise<PageResult<Partial<MatchQuery> & { season: Partial<SeasonQuery> | null }>>
  getMatchById(matchId: string): Promise<(Partial<MatchQuery> & { season: Partial<SeasonQuery> | null }) | undefined>
}
