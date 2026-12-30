import { Board } from '../model/arena/board.entity'
import { Cypher } from '../model/arena/cypher.entity'

export const CypherRepo = Symbol('CypherRepo')

export interface CypherRepo {
  getCyphersByArenaId(arenaId: string, boards?: Board[]): Promise<Cypher[]>
  save(cyphers: Cypher[]): Promise<void>
  delete(cyphers: Cypher[]): Promise<void>
}
