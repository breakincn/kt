import { events } from '../../../../../shared/schemas/management.schema'
import { EventFactory } from '../../../../domain/factory/event.factory'
import { Event } from '../../../../domain/model/event.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof events>>
type Insert = Insertable<Kyselify<typeof events>>

export class EventMapper {
  static toPO(event: Event): Insert {
    return {
      id: event.id.value,
      name: event.name.content,
      style: event.style.name,
      status: event.status.name,
      bibNoSpec: {
        prefix: event.bibNoSpec.prefix ?? null,
        suffix: event.bibNoSpec.suffix ?? null,
        startNo: event.bibNoSpec.startNo,
        endNo: event.bibNoSpec.endNo
      },
      type: event.type.name,
      matchId: event.matchId.value,
      tenantId: event.tenantId.value
    }
  }

  static toEntity(po: Select): Event {
    return EventFactory.create({
      id: po.id,
      name: po.name,
      type: po.type,
      style: po.style,
      status: po.status,
      bibNoSpec: po.bibNoSpec,
      matchId: po.matchId,
      tenantId: po.tenantId
    })
  }
}
