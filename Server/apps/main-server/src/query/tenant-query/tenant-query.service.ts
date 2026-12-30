import { Photo } from '../../shared/ddd/value-objects/photo.vo'
import { Paginate } from '../../shared/paginate/paginate'
import { DateTimeHelper } from '../../shared/utils/date/date-time-helper'
import { TenantQueryRepo } from './tenant-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class TenantQueryService {
  constructor(@Inject(TenantQueryRepo) private readonly tenantQueryRepo: TenantQueryRepo) {}

  public async getTenants(queryObject: { nameLike?: string; phoneLike?: string }, paginate: Paginate) {
    const result = await this.tenantQueryRepo.getTenants(queryObject, paginate)
    return {
      data: result.data.map((tenant) => ({
        id: tenant.id,
        name: tenant.name,
        phone: tenant.phone ?? null,
        avatar: tenant.avatarPath ? Photo.fullUrl(tenant.avatarPath) : null,
        createdAt: new DateTimeHelper(tenant.createdAt).formatToLocalDateTimeString()
      })),
      pagination: result.pagination
    }
  }
}
