import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import {
  SubAccountListItem,
  SubAccountPO,
  SubAccountRepo,
  SubAccountStatus
} from '../../../../domain/port/sub-account.repo'
import { SubRoleTypeEnum } from '../../../../types/sub-role-type.enum'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class SubAccountRepoImpl implements SubAccountRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getByUserId(userId: string): Promise<SubAccountPO | undefined> {
    return await this.txHost.tx
      .selectFrom('tenant_sub_accounts')
      .selectAll()
      .where('userId', '=', userId)
      .executeTakeFirst()
  }

  async listByTenantId(tenantId: string): Promise<SubAccountListItem[]> {
    const rows = await this.txHost.tx
      .selectFrom('users as u')
      .leftJoin('normal_passports as p', 'p.userId', 'u.id')
      .leftJoin('tenant_sub_accounts as s', 's.userId', 'u.id')
      .select([
        'u.id as userId',
        'u.nickname',
        'u.isTenantOwner',
        'u.createdAt',
        'p.username',
        's.subRole',
        's.status'
      ])
      .where('u.tenantId', '=', tenantId)
      .where((eb) => eb.or([eb('u.isTenantOwner', '=', true), eb('s.tenantId', '=', tenantId)]))
      .orderBy('u.createdAt', 'desc')
      .execute()
    return rows.map((row) => {
      const isOwner = Boolean(row.isTenantOwner)
      return {
        userId: row.userId,
        username: row.username ?? null,
        nickname: row.nickname ?? null,
        isOwner,
        subRole: isOwner ? null : (row.subRole as SubRoleTypeEnum),
        status: isOwner ? 'active' : (row.status as SubAccountStatus),
        createdAt: row.createdAt
      }
    })
  }

  async save(props: {
    userId: string
    tenantId: string
    subRole: SubRoleTypeEnum
    status: SubAccountStatus
    createdByUserId: string
  }): Promise<void> {
    await this.txHost.tx.insertInto('tenant_sub_accounts').values(props).execute()
  }

  async setSubRole(userId: string, subRole: SubRoleTypeEnum): Promise<void> {
    await this.txHost.tx
      .updateTable('tenant_sub_accounts')
      .set({ subRole })
      .where('userId', '=', userId)
      .execute()
  }

  async setStatus(userId: string, status: SubAccountStatus): Promise<void> {
    await this.txHost.tx
      .updateTable('tenant_sub_accounts')
      .set({ status })
      .where('userId', '=', userId)
      .execute()
  }
}
