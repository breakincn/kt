import { json } from '../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../shared/schemas/kysely'
import { BoardDisplayInput, BoardDisplayParams, BoardDisplayRepo } from './board-display.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class BoardDisplayRepoImpl implements BoardDisplayRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getMatchTenant(matchId: string): Promise<{ id: string; tenantId: string } | undefined> {
    return this.txHost.tx.selectFrom('matches').select(['id', 'tenantId']).where('id', '=', matchId).executeTakeFirst()
  }

  public async getBoardInMatch(
    boardId: string,
    matchId: string
  ): Promise<{ boardId: string; arenaId: string } | undefined> {
    return this.txHost.tx
      .selectFrom('boards')
      .innerJoin('arenas', 'arenas.id', 'boards.arenaId')
      .select(['boards.id as boardId', 'boards.arenaId as arenaId'])
      .where('boards.id', '=', boardId)
      .where('arenas.matchId', '=', matchId)
      .executeTakeFirst()
  }

  public async getDisplay(boardId: string) {
    const row = await this.txHost.tx
      .selectFrom('board_displays')
      .select(['category', 'kind', 'params', 'revision'])
      .where('boardId', '=', boardId)
      .executeTakeFirst()
    if (!row) return undefined
    return {
      category: row.category,
      kind: row.kind,
      params: (row.params ?? {}) as BoardDisplayParams,
      revision: row.revision
    }
  }

  public async saveDisplay(input: BoardDisplayInput): Promise<{ revision: number }> {
    const existing = await this.getDisplay(input.boardId)
    if (!existing) {
      await this.txHost.tx
        .insertInto('board_displays')
        .values({
          boardId: input.boardId,
          tenantId: input.tenantId,
          matchId: input.matchId,
          category: input.category,
          kind: input.kind,
          params: json(input.params) as any,
          revision: 1,
          updatedBy: input.updatedBy
        })
        .execute()
      return { revision: 1 }
    }

    const revision = existing.revision + 1
    await this.txHost.tx
      .updateTable('board_displays')
      .set({
        category: input.category,
        kind: input.kind,
        params: json(input.params) as any,
        revision,
        updatedBy: input.updatedBy
      })
      .where('boardId', '=', input.boardId)
      .execute()
    return { revision }
  }
}
