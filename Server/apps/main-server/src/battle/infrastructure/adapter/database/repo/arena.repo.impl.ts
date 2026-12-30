import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Arena } from '../../../../domain/model/arena/arena.entity'
import { Board } from '../../../../domain/model/arena/board.entity'
import { Cypher } from '../../../../domain/model/arena/cypher.entity'
import { ArenaRepo } from '../../../../domain/repo/arena.repo'
import { BoardRepo } from '../../../../domain/repo/board.repo'
import { CypherRepo } from '../../../../domain/repo/cypher.repo'
import { ArenaMapper } from '../mapper/arena.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class ArenaRepoImpl implements ArenaRepo {
  constructor(
    @Inject(BoardRepo) private readonly boardRepo: BoardRepo,
    @Inject(CypherRepo) private readonly cypherRepo: CypherRepo,
    private readonly txHost: TransactionHost<MyKyselyAdapter>
  ) {}

  public async getArenaByMatchId(matchId: string): Promise<Arena | undefined> {
    const arenaPO = await this.txHost.tx
      .selectFrom('arenas')
      .selectAll()
      .where('matchId', '=', matchId)
      .executeTakeFirst()
    if (!arenaPO) return undefined
    const boards = await this.boardRepo.getBoardsByArenaId(arenaPO.id)
    const cyphers = await this.cypherRepo.getCyphersByArenaId(arenaPO.id, boards)
    return ArenaMapper.toEntity(arenaPO, boards, cyphers)
  }

  public async save(arena: Arena): Promise<void> {
    const po = ArenaMapper.toPO(arena)
    await this.txHost.tx.insertInto('arenas').values(po).onDuplicateKeyUpdate(po).execute()
    await this.saveBoards(arena.boards, arena.id.value)
    await this.saveCyphers(arena.cyphers, arena.id.value)
  }

  private async saveCyphers(cyphers: Cypher[], arenaId: string): Promise<void> {
    const oldCyphers = await this.cypherRepo.getCyphersByArenaId(arenaId)
    const cyphersToDel = oldCyphers.filter((cypher) => !cyphers.find((b) => b.id.value === cypher.id.value))
    await this.cypherRepo.delete(cyphersToDel)
    await this.cypherRepo.save(cyphers)
  }

  private async saveBoards(boards: Board[], arenaId: string): Promise<void> {
    const oldBoards = await this.boardRepo.getBoardsByArenaId(arenaId)
    const boardsToDel = oldBoards.filter((board) => !boards.find((b) => b.id.value === board.id.value))
    await this.boardRepo.delete(boardsToDel)
    await this.boardRepo.save(boards)
  }
}
