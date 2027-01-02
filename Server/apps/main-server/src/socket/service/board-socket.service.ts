import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

export interface ResolvedBoard {
  boardId: string
  boardName: string
  arenaId: string
  matchId: string
  tenantId: string
}

@Injectable()
export class BoardSocketService {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  // boards.code 没有唯一索引，必须用 code + matchId 双条件定位
  public async resolveBoard(matchId: string, code: string): Promise<ResolvedBoard | undefined> {
    return this.txHost.tx
      .selectFrom('boards')
      .innerJoin('arenas', 'arenas.id', 'boards.arenaId')
      .innerJoin('matches', 'matches.id', 'arenas.matchId')
      .select([
        'boards.id as boardId',
        'boards.name as boardName',
        'boards.arenaId as arenaId',
        'matches.id as matchId',
        'matches.tenantId as tenantId'
      ])
      .where('matches.id', '=', matchId)
      .where('boards.code', '=', code)
      .executeTakeFirst()
  }
}
