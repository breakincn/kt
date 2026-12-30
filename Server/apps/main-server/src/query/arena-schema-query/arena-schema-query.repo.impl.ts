import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { ArenaSchemaQueryRepo } from './arena-schema-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class ArenaSchemaQueryRepoImpl implements ArenaSchemaQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getArenaSchemasByMatchId(matchId: string) {
    const result = await this.txHost.tx.selectFrom('arena_schemas').selectAll().where('matchId', '=', matchId).execute()
    return result
  }
}
