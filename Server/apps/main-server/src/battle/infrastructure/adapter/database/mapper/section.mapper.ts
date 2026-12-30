import { sections } from '../../../../../shared/schemas'
import { Section } from '../../../../domain/model/match-schedule/section.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable } from 'kysely'

type Insert = Insertable<Kyselify<typeof sections>>

export class SectionMapper {
  public static toPO(entity: Section): Insert {
    return {
      id: entity.id.value,
      index: entity.index,
      phaseId: entity.phaseId.value,
      unitId: entity.unitId.value,
      alias: entity.alias,
      cypher: entity.cypher
    }
  }
}
