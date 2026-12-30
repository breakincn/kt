import { Paginate } from '../../shared/paginate/paginate'
import { PageResult } from '../../shared/paginate/paginate-kysely-helper'
import { MomentQuery } from '../query-type'

export const MomentQueryRepo = Symbol('MomentQueryRepo')
export interface MomentQueryRepo {
  getMomentsOfMatch(matchId: string, paginateObj: Paginate): Promise<PageResult<MomentQuery>>
  getMomentsOfSeason(seasonId: string, paginateObj: Paginate): Promise<PageResult<MomentQuery>>
}
