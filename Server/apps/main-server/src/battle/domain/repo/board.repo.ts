import { Board } from '../model/arena/board.entity'

export const BoardRepo = Symbol('BoardRepo')

export interface BoardRepo {
  save(board: Board): Promise<void>
  save(boards: Board[]): Promise<void>
  getBoardsByArenaId(arenaId: string): Promise<Board[]>
  delete(board: Board): Promise<void>
  delete(boards: Board[]): Promise<void>
}
