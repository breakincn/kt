import { Athlete } from '../../../../../manage/domain/model/athlete.entity'
import ID from '../../../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../../../shared/ddd/value-objects/text.vo'
import { participants } from '../../../../../shared/schemas'
import { Participant, ParticipantType } from '../../../../domain/model/participant.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof participants>>
type Insert = Insertable<Kyselify<typeof participants>>

export class ParticipantMapper {
  public static toEntity(po: Select, athletes: Athlete[]): Participant {
    return new Participant({
      id: new ID(po.id),
      name: new Text(po.name),
      bibNo: new Text(po.bibNo),
      isExempt: po.isExempt,
      initialRank: po.initialRank,
      type: new ParticipantType(po.type),
      representId: new ID(po.representId),
      athletes: athletes,
      eventId: new ID(po.eventId)
    })
  }

  public static toPO(entity: Participant): Insert {
    return {
      id: entity.id.value,
      name: entity.name.content,
      bibNo: entity.bibNo.content,
      isExempt: entity.isExempt,
      initialRank: entity.initialRank,
      type: entity.type.name,
      representId: entity.representId.value,
      eventId: entity.eventId.value,
      athletes: entity.athletes.map((a) => a.id.value)
    }
  }
}
