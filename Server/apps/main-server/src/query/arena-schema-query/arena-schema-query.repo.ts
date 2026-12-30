export const ArenaSchemaQueryRepo = Symbol('ArenaSchemaQueryRepo')

export interface ArenaSchemaQueryRepo {
  getArenaSchemasByMatchId(matchId: string): Promise<any>
}
