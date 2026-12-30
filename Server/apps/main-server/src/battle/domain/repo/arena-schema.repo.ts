import { ArenaSchema } from '../model/arena-schema/arena.schema.entity'

export const ArenaSchemaRepo = Symbol('ArenaSchemaRepo')

export interface ArenaSchemaRepo {
  getArenaSchemaById(id: string): Promise<ArenaSchema | undefined>
  save(arenaSchema: ArenaSchema): Promise<void>
  delete(arenaSchema: ArenaSchema): Promise<void>
}
