import { BoardDisplayCategoryEnum } from '../../../battle/type/board-display-category.enum'
import { BoardDisplayKindEnum } from '../../../battle/type/board-display-kind.enum'

export const BoardDisplayRepo = Symbol('BoardDisplayRepo')

export interface BoardDisplayParams {
  welcomeIndex?: number
  phaseId?: string
  groupId?: string
  battleId?: string
}

export interface BoardDisplayInput {
  boardId: string
  tenantId: string
  matchId: string
  category: BoardDisplayCategoryEnum
  kind: BoardDisplayKindEnum
  params: BoardDisplayParams
  updatedBy: string | null
}

export interface BoardDisplayRepo {
  getMatchTenant(matchId: string): Promise<{ id: string; tenantId: string } | undefined>
  getBoardInMatch(boardId: string, matchId: string): Promise<{ boardId: string; arenaId: string } | undefined>
  getDisplay(
    boardId: string
  ): Promise<
    | { category: BoardDisplayCategoryEnum; kind: BoardDisplayKindEnum; params: BoardDisplayParams; revision: number }
    | undefined
  >
  saveDisplay(input: BoardDisplayInput): Promise<{ revision: number }>
}
