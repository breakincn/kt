import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { TenantFactory } from '../../../../domain/factory/tenant.factory'
import { Tenant } from '../../../../domain/model/tenant.entity'
import { TenantRepo } from '../../../../domain/port/tenant.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { sql } from 'kysely'

@Injectable()
export class TenantRepoImpl implements TenantRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async save(tenant: Tenant): Promise<void> {
    await this.txHost.tx
      .insertInto('tenants')
      .values({
        id: tenant.id.value,
        name: tenant.name.value,
        phone: tenant.phone?.number ?? null,
        avatarPath: tenant.avatar?.path ?? null
      })
      .onDuplicateKeyUpdate({
        name: tenant.name.value,
        phone: tenant.phone?.number ?? null,
        avatarPath: tenant.avatar?.path ?? null
      })
      .execute()
  }

  async isNameDup(name: string): Promise<boolean> {
    const result = await sql<{
      isExists: number
    }>`select exists (select 1 from tenants where name = ${name}) as isExists`.execute(this.txHost.tx)
    return result.rows[0].isExists === 1
  }

  async getTenantByName(name: string): Promise<Tenant | undefined> {
    const tenantPO = await this.txHost.tx.selectFrom('tenants').selectAll().where('name', '=', name).executeTakeFirst()
    if (tenantPO) {
      return TenantFactory.create({
        id: tenantPO.id,
        name: tenantPO.name,
        phone: tenantPO.phone ?? null,
        avatarUrlOrPath: tenantPO.avatarPath ?? null
      })
    }
  }

  async getTenantById(id: string): Promise<Tenant | undefined> {
    const tenantPO = await this.txHost.tx.selectFrom('tenants').selectAll().where('id', '=', id).executeTakeFirst()
    if (tenantPO) {
      return TenantFactory.create({
        id: tenantPO.id,
        name: tenantPO.name,
        phone: tenantPO.phone ?? null,
        avatarUrlOrPath: tenantPO.avatarPath ?? null
      })
    }
  }
}
