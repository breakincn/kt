import ID from '../../../../../shared/ddd/value-objects/identifier.vo'
import { arenas } from '../../../../../shared/schemas'
import { ArenaStatus } from '../../../../domain/model/arena/arena-status.vo'
import { Arena } from '../../../../domain/model/arena/arena.entity'
import { Board } from '../../../../domain/model/arena/board.entity'
import { Cypher } from '../../../../domain/model/arena/cypher.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type ArenaSelect = Selectable<Kyselify<typeof arenas>>
type ArenaInsert = Insertable<Kyselify<typeof arenas>>

export class ArenaMapper {
  public static toEntity(po: ArenaSelect, boards: Board[], cyphers: Cypher[]): Arena {
    return new Arena({
      id: new ID(po.id),
      status: new ArenaStatus(po.status),
      matchId: new ID(po.matchId),
      unitId: po.unitId ? new ID(po.unitId) : null,
      boards: boards,
      cyphers: cyphers
    })
  }

  public static toPO(entity: Arena): ArenaInsert {
    const entityPO: ArenaInsert = {
      id: entity.id.value,
      status: entity.status.name,
      matchId: entity.matchId.value,
      unitId: entity.unitId?.value ?? null
    }
    return entityPO
  }
}
