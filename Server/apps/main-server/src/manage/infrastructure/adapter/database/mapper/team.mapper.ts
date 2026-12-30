import { teams } from '../../../../../shared/schemas'
import { DateTimeHelper } from '../../../../../shared/utils/date/date-time-helper'
import { TeamFactory } from '../../../../domain/factory/team.factory'
import { Team } from '../../../../domain/model/team.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof teams>>
type Insert = Insertable<Kyselify<typeof teams>>

export class TeamMapper {
  public static toPO(team: Team): Insert {
    return {
      id: team.id.value,
      name: team.name.content,
      description: team.description.content,
      logoPath: team.logo.path,
      clubName: team.club?.content ?? null,
      country: team.country?.isoAlpha2 ?? null,
      invite: team.invite
        ? {
            code: team.invite.code,
            expiredAt: new DateTimeHelper(team.invite.expireAt).formatToLocalDateTimeString()
          }
        : null,
      userId: team.userId?.value ?? null
    }
  }

  public static toEntity(po: Select): Team {
    return TeamFactory.create({
      id: po.id,
      name: po.name,
      description: po.description,
      logo: po.logoPath,
      clubName: po.clubName,
      country: po.country,
      invite: po.invite
        ? {
            code: po.invite.code,
            expireAt: new Date(po.invite.expiredAt)
          }
        : null,
      ownerUserId: po.userId
    })
  }
}
