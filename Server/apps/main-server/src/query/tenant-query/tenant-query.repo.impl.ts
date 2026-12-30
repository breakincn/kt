import { Paginate } from '../../shared/paginate/paginate'
import { executeWithPagination } from '../../shared/paginate/paginate-kysely-helper'
import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { TenantQueryRepo } from './tenant-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class TenantQueryRepoImpl implements TenantQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getTenants(
    queryObject: {
      nameLike?: string
      phoneLike?: string
    },
    paginateObject: Paginate
  ) {
    let query = this.txHost.tx.selectFrom('tenants').selectAll('tenants')
    if (queryObject.nameLike) {
      query = query.where('name', 'like', `%${queryObject.nameLike}%`)
    }
    if (queryObject.phoneLike) {
      query = query.where('phone', 'like', `%${queryObject.phoneLike}%`)
    }
    return await executeWithPagination(query, paginateObject)
  }
}
