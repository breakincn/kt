import { Paginate } from '../../shared/paginate/paginate'
import { executeWithPagination } from '../../shared/paginate/paginate-kysely-helper'
import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { MomentQueryRepo } from './moment-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class MomentQueryRepoImpl implements MomentQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getMomentsOfMatch(matchId: string, paginateObj: Paginate) {
    const query = this.txHost.tx
      .selectFrom('moments')
      .where('matchId', '=', matchId)
      .selectAll()
      .orderBy('createdAt', 'desc')
    const result = await executeWithPagination(query, paginateObj)
    return result
  }

  public async getMomentsOfSeason(seasonId: string, paginateObj: Paginate) {
    const query = this.txHost.tx
      .selectFrom('moments')
      .selectAll()
      .where('matchId', 'in', (eb) =>
        eb.selectFrom('matches').select(['id']).where('seasonId', '=', seasonId)
      )
      .orderBy('createdAt', 'desc')
    const result = await executeWithPagination(query, paginateObj)
    return result
  }
}
