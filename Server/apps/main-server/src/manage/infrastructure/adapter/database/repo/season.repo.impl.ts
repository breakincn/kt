import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Season } from '../../../../domain/model/season.entity'
import { SeasonRepo } from '../../../../domain/port/season.repo'
import { SeasonMapper } from '../mapper/season.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { sql } from 'kysely'

@Injectable()
export class SeasonRepoImpl implements SeasonRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async save(season: Season): Promise<void> {
    const seasonPO = SeasonMapper.toPO(season)
    await this.txHost.tx.insertInto('seasons').values(seasonPO).onDuplicateKeyUpdate(seasonPO).execute()
  }

  async delete(season: Season): Promise<void> {
    await this.txHost.tx
      .deleteFrom('seasons')
      .where('id', '=', season.id.value)
      .where('tenantId', '=', season.tenantId.value)
      .execute()
  }

  async isNameDup(name: string): Promise<boolean> {
    const result = await sql<{
      isExists: number
    }>`select exists (select 1 from seasons where name = ${name}) as isExists`.execute(this.txHost.tx)
    return result.rows[0].isExists === 1
  }

  async getSeasonById(seasonId: string): Promise<Season | undefined> {
    const sql = this.txHost.tx.selectFrom('seasons').selectAll().where('id', '=', seasonId)
    const seasonPO = await sql.executeTakeFirst()
    if (seasonPO) {
      return SeasonMapper.toEntity(seasonPO)
    }
  }

  async getSeasonByIdAndTenantId(seasonId: string, tenantId: string): Promise<Season | undefined> {
    const sql = this.txHost.tx
      .selectFrom('seasons')
      .selectAll()
      .where('id', '=', seasonId)
      .where('tenantId', '=', tenantId)
    const seasonPO = await sql.executeTakeFirst()
    if (seasonPO) {
      return SeasonMapper.toEntity(seasonPO)
    }
  }
}
