import { teamMembers } from '../../../../../shared/schemas'
import { TeamMemberFactory } from '../../../../domain/factory/team-member.factory'
import { TeamMember } from '../../../../domain/model/team-member.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof teamMembers>>
type Insert = Insertable<Kyselify<typeof teamMembers>>

export class TeamMemberMapper {
  public static toPO(entity: TeamMember): Insert {
    return {
      id: entity.id.value,
      teamId: entity.teamId.value,
      userId: entity.userId.value,
      athleteId: entity.athleteId.value,
      isOwner: entity.isOwner
    }
  }

  public static toEntity(po: Select): TeamMember {
    return TeamMemberFactory.create({
      id: po.id,
      teamId: po.teamId,
      userId: po.userId,
      athleteId: po.athleteId,
      isOwner: po.isOwner
    })
  }
}
