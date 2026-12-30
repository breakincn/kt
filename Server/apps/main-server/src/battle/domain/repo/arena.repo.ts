import { Arena } from '../model/arena/arena.entity'

export const ArenaRepo = Symbol('ArenaRepo')

export interface ArenaRepo {
  getArenaByMatchId(matchId: string): Promise<Arena | undefined>
  save(arena: Arena): Promise<void>
}
