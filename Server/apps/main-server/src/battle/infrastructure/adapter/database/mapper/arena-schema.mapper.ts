import { arenaSchemas } from '../../../../../shared/schemas'
import { ArenaSchemaFactory } from '../../../../domain/factory/arena-schema.factory'
import { ArenaSchema } from '../../../../domain/model/arena-schema/arena.schema.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof arenaSchemas>>
type Insert = Insertable<Kyselify<typeof arenaSchemas>>

export class ArenaSchemaMapper {
  public static toPO(entity: ArenaSchema): Insert {
    return {
      id: entity.id.value,
      name: entity.name.content,
      matchId: entity.matchId.value,
      referees: entity.referees.map((r) => r.map((id) => id.value))
    }
  }

  public static toEntity(po: Select): ArenaSchema {
    return ArenaSchemaFactory.create({
      id: po.id,
      name: po.name,
      matchId: po.matchId,
      referees: po.referees
    })
  }
}
