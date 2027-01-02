export const ScreenRepo = Symbol('ScreenRepo')

export interface ScreenBoardInfo {
  boardId: string
  boardName: string
  arenaId: string
  matchId: string
  tenantId: string
}

export interface ScreenDisplayState {
  boardId: string
  matchId: string
  category: string
  kind: string
  params: Record<string, unknown>
  revision: number
  updatedAt: Date
}

export interface ScreenRepo {
  // boards.code 没有唯一索引，必须用 code + matchId 双条件定位
  resolveBoard(matchId: string, code: string): Promise<ScreenBoardInfo | undefined>
  getDisplay(boardId: string): Promise<ScreenDisplayState | undefined>
  getMatchVisual(matchId: string): Promise<Record<string, any> | undefined>
  getRunningOrder(matchId: string): Promise<Record<string, any>[]>
  getLiveBattle(matchId: string, battleId?: string): Promise<Record<string, any> | undefined>
  getScoreSheet(matchId: string, battleId?: string): Promise<Record<string, any> | undefined>
  getRankings(matchId: string, phaseId?: string, groupId?: string): Promise<Record<string, any>[]>
}
