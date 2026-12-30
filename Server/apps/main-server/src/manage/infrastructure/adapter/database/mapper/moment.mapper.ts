import { moments } from '../../../../../shared/schemas/management.schema'
import { MomentFactory } from '../../../../domain/factory/moment.factory'
import { Moment } from '../../../../domain/model/moment.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof moments>>
type Insert = Insertable<Kyselify<typeof moments>>

export class MomentMapper {
  static toEntity(po: Select): Moment {
    return MomentFactory.create({
      id: po.id,
      urlOrPath: po.path,
      description: po.description,
      matchId: po.matchId,
      tenantId: po.tenantId,
      createdAt: po.createdAt
    })
  }

  static toPO(moment: Moment): Insert {
    return {
      id: moment.id.value,
      path: moment.photo.path,
      description: moment.description?.content ?? null,
      matchId: moment.matchId.value,
      tenantId: moment.tenantId.value
    }
  }
}
