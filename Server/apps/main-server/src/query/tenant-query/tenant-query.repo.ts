import { Paginate } from '../../shared/paginate/paginate'
import { PageResult } from '../../shared/paginate/paginate-kysely-helper'
import { TenantQuery } from '../query-type'

export const TenantQueryRepo = Symbol('TenantQueryRepo')

export interface TenantQueryRepo {
  getTenants(
    queryObject: { nameLike?: string; phoneLike?: string },
    paginate: Paginate
  ): Promise<PageResult<TenantQuery>>
}
