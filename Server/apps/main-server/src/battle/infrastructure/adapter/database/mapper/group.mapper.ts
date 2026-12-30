import ID from '../../../../../shared/ddd/value-objects/identifier.vo'
import { groups } from '../../../../../shared/schemas'
import { Battle } from '../../../../domain/model/battle/battle.entity'
import { GroupMember } from '../../../../domain/model/group/group-member.entity'
import { Group } from '../../../../domain/model/group/group.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type GroupSelect = Selectable<Kyselify<typeof groups>>
type GroupInsert = Insertable<Kyselify<typeof groups>>

export class GroupMapper {
  public static toEntity(po: GroupSelect, members: GroupMember[], battles: Battle[]): Group {
    return new Group(new ID(po.id), po.index, new ID(po.phaseId), members, battles)
  }

  public static toPO(entity: Group): GroupInsert {
    return {
      id: entity.id.value,
      index: entity.index,
      phaseId: entity.phaseId.value
    }
  }
}
