import { MyKyselyAdapter } from '../shared/schemas/kysely'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class Service {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getMatchById(matchId: string) {
    const result = await this.txHost.tx.selectFrom('matches').selectAll().where('id', '=', matchId).executeTakeFirst()
    if (!result) return undefined
    return result
  }

  public async getArenaByMatchId(matchId: string) {
    const result = await this.txHost.tx
      .selectFrom('arenas')
      .selectAll()
      .where('matchId', '=', matchId)
      .executeTakeFirst()
    if (!result) return undefined
    return result
  }

  public async getBoardByCodeAndArenaId(code: string, arenaId: string) {
    const result = await this.txHost.tx
      .selectFrom('boards')
      .selectAll()
      .where('code', '=', code)
      .where('arenaId', '=', arenaId)
      .executeTakeFirst()
    if (!result) return undefined
    return result
  }
}
