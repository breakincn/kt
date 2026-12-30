import { Paginate } from '../../shared/paginate/paginate'
import { executeWithPagination } from '../../shared/paginate/paginate-kysely-helper'
import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { SeasonQueryRepo } from './season-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class SeasonQueryRepoImpl implements SeasonQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getSeasons(
    queryObject: { nameLike?: string | undefined; tenantId?: string | undefined },
    paginateObject: Paginate
  ) {
    let query = this.txHost.tx.selectFrom('seasons').selectAll().orderBy('createdAt', 'desc')
    if (queryObject.tenantId) {
      query = query.where('tenantId', '=', queryObject.tenantId)
    }
    if (queryObject.nameLike) {
      query = query.where('name', 'like', `%${queryObject.nameLike}%`)
    }

    const result = await executeWithPagination(query, paginateObject)
    return result
  }

  public async getSeasonById(seasonId: string) {
    const season = await this.txHost.tx
      .selectFrom('seasons')
      .where('id', '=', seasonId)
      .selectAll()
      .executeTakeFirst()
    return season
  }
}
