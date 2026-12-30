import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Official } from '../../../../domain/model/official.entity'
import { OfficialRepo } from '../../../../domain/port/official.repo'
import { OfficialMapper } from '../mapper/official.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class OfficialRepoImpl implements OfficialRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async save(official: Official): Promise<void> {
    const officialPO = OfficialMapper.toPO(official)
    await this.txHost.tx.insertInto('officials').values(officialPO).onDuplicateKeyUpdate(officialPO).execute()
  }

  async delete(official: Official): Promise<void> {
    await this.txHost.tx.deleteFrom('officials').where('id', '=', official.id.value).execute()
  }

  async getOfficialById(officialId: string): Promise<Official | undefined> {
    const sql = this.txHost.tx.selectFrom('officials').selectAll().where('id', '=', officialId)
    const officialPO = await sql.executeTakeFirst()
    if (officialPO) {
      return OfficialMapper.toEntity(officialPO)
    }
  }

  async getOfficialsByIds(officialIds: string[]): Promise<Official[]> {
    const sqlStr = this.txHost.tx
      .selectFrom('officials')
      .selectAll()
      .where('id', 'in', officialIds.length === 0 ? [''] : officialIds)
    const officialPOs = await sqlStr.execute()
    return officialPOs.map((po) => OfficialMapper.toEntity(po))
  }

  async getOfficialByIdAndTenantId(officialId: string, tenantId: string): Promise<Official | undefined> {
    const sql = this.txHost.tx
      .selectFrom('officials')
      .selectAll()
      .where('id', '=', officialId)
      .where('tenantId', '=', tenantId)
    const officialPO = await sql.executeTakeFirst()
    if (officialPO) {
      return OfficialMapper.toEntity(officialPO)
    }
  }

  async getOfficialsByMatchId(matchId: string): Promise<Official[]> {
    const sql = this.txHost.tx.selectFrom('officials').selectAll().where('matchId', '=', matchId)
    const officialPOs = await sql.execute()
    return officialPOs.map((po) => OfficialMapper.toEntity(po))
  }
}
