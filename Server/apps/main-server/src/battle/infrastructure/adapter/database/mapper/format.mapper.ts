import { Event } from '../../../../../manage/domain/model/event.entity'
import ID from '../../../../../shared/ddd/value-objects/identifier.vo'
import { formats, phases } from '../../../../../shared/schemas'
import { Format } from '../../../../domain/model/phase/format.entity'
import { RunningStatus } from '../../../../domain/model/running-status.vo'
import { PhaseMapper } from './phase.mapper'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type FormatSelect = Selectable<Kyselify<typeof formats>>
type PhaseSelect = Selectable<Kyselify<typeof phases>>

type FormatInsert = Insertable<Kyselify<typeof formats>>

export class FormatMapper {
  public static toEntity(event: Event, formatPO: FormatSelect, phasesPO: PhaseSelect[]): Format {
    const phases = phasesPO.map((po) => PhaseMapper.toEntity(po, []))
    return new Format(new ID(formatPO.id), event, phases, new RunningStatus(formatPO.status))
  }

  public static toPO(entity: Format): FormatInsert {
    const entityPO: FormatInsert = {
      id: entity.id.value,
      eventId: entity.event.id.value,
      status: entity.status.name
    }
    return entityPO
  }
}
