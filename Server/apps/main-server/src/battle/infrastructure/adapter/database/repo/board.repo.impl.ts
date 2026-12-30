import { values } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Board } from '../../../../domain/model/arena/board.entity'
import { BoardRepo } from '../../../../domain/repo/board.repo'
import { BoardMapper } from '../mapper/board.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class BoardRepoImpl implements BoardRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async save(board: Board): Promise<void>
  public async save(boards: Board[]): Promise<void>
  public async save(boardOrBoards: Board | Board[]): Promise<void> {
    const boards = boardOrBoards instanceof Board ? [boardOrBoards] : boardOrBoards
    const boardPOs = boards.map((b) => BoardMapper.toPO(b))
    if (boardPOs.length !== 0)
      await this.txHost.tx
        .insertInto('boards')
        .values(boardPOs)
        .onDuplicateKeyUpdate((eb) => ({
          name: values(eb.ref('name')),
          code: values(eb.ref('code'))
        }))
        .execute()
  }

  public async getBoardsByArenaId(arenaId: string): Promise<Board[]> {
    const po = await this.txHost.tx.selectFrom('boards').selectAll().where('arenaId', '=', arenaId).execute()
    return po.map((po) => BoardMapper.toEntity(po))
  }

  public async delete(board: Board): Promise<void>
  public async delete(boards: Board[]): Promise<void>
  public async delete(boardOrBoards: Board | Board[]): Promise<void> {
    const boards = boardOrBoards instanceof Board ? [boardOrBoards] : boardOrBoards
    const boardIds = boards.map((board) => board.id.value)
    if (boardIds.length !== 0) await this.txHost.tx.deleteFrom('boards').where('id', 'in', boardIds).execute()
  }
}
