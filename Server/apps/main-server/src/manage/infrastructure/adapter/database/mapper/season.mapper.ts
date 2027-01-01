import { seasons } from '../../../../../shared/schemas/management.schema'
import { SeasonFactory } from '../../../../domain/factory/season.factory'
import { Season } from '../../../../domain/model/season.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof seasons>>
type Insert = Insertable<Kyselify<typeof seasons>>

export class SeasonMapper {
  static toEntity(po: Select): Season {
    return SeasonFactory.create({
      id: po.id,
      name: po.name,
      tenantId: po.tenantId,
      logoUrlOrPath: po.logoPath ?? null,
      visualUrlOrPath: po.visualPath ?? null,
      startFrom: po.startFrom ?? null,
      endAt: po.endAt ?? null
    })
  }

  static toPO(season: Season): Insert {
    return {
      id: season.id.value,
      name: season.name.content,
      tenantId: season.tenantId.value,
      logoPath: season.logo?.path ?? null,
      visualPath: season.visual?.path ?? null,
      startFrom: season.seasonDate?.startFrom ?? null,
      endAt: season.seasonDate?.endAt ?? null
    }
  }
}
