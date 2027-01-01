import { Paginate } from '../shared/paginate/paginate'
import { executeWithPagination } from '../shared/paginate/paginate-kysely-helper'
import { DATABASE } from '../shared/schemas/kysely'
import { Inject, Injectable } from '@nestjs/common'
import { Kysely } from 'kysely'
import { KYSELY_MODULE_CONNECTION_TOKEN } from 'nestjs-kysely'

export type AuditLogFilter = {
  actorUserId?: string
  action?: string
  startFrom?: string
  endAt?: string
}

@Injectable()
export class AuditLogService {
  constructor(@Inject(KYSELY_MODULE_CONNECTION_TOKEN) private readonly kysely: Kysely<DATABASE>) {}

  async list(tenantId: string, filter: AuditLogFilter, paginate: Paginate) {
    let query = this.kysely
      .selectFrom('audit_logs as a')
      .leftJoin('users as u', 'u.id', 'a.actorUserId')
      .leftJoin('normal_passports as p', 'p.userId', 'a.actorUserId')
      .leftJoin('tenant_sub_accounts as s', 's.userId', 'a.actorUserId')
      .select([
        'a.id',
        'a.actorUserId',
        'a.action',
        'a.entityType',
        'a.entityId',
        'a.method',
        'a.path',
        'a.statusCode',
        'a.payloadJson',
        'a.ip',
        'a.createdAt',
        'u.nickname as actorNickname',
        'p.username as actorUsername',
        's.subRole as actorSubRole'
      ])
      .where('a.tenantId', '=', tenantId)
      .orderBy('a.createdAt', 'desc')

    if (filter.actorUserId) {
      query = query.where('a.actorUserId', '=', filter.actorUserId)
    }
    if (filter.action) {
      query = query.where('a.action', '=', filter.action)
    }
    if (filter.startFrom) {
      query = query.where('a.createdAt', '>=', new Date(filter.startFrom))
    }
    if (filter.endAt) {
      query = query.where('a.createdAt', '<=', new Date(filter.endAt))
    }

    return await executeWithPagination(query, paginate)
  }
}
