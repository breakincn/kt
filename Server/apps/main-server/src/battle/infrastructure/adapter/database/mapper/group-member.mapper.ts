import ID from '../../../../../shared/ddd/value-objects/identifier.vo'
import { groupMembers } from '../../../../../shared/schemas'
import { GroupMember } from '../../../../domain/model/group/group-member.entity'
import { Participant } from '../../../../domain/model/participant.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type GroupMemberSelect = Selectable<Kyselify<typeof groupMembers>>
type GroupMemberInsert = Insertable<Kyselify<typeof groupMembers>>

export class GroupMemberMapper {
  public static toEntity(po: GroupMemberSelect, participant: Participant): GroupMember {
    return new GroupMember({
      id: new ID(po.id),
      groupId: new ID(po.groupId),
      participant,
      score: po.score,
      round: po.round,
      vote: po.vote,
      standing: po.standing
    })
  }

  public static toPO(entity: GroupMember): GroupMemberInsert {
    return {
      id: entity.id.value,
      groupId: entity.groupId.value,
      participantId: entity.participant.id.value,
      score: entity.score,
      round: entity.round,
      vote: entity.vote,
      standing: entity.standing
    }
  }
}
