import { athletes } from '../../../../../shared/schemas/management.schema'
import { AthleteFactory } from '../../../../domain/factory/athlete.factory'
import { Athlete } from '../../../../domain/model/athlete.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof athletes>>
type Insert = Insertable<Kyselify<typeof athletes>>

export class AthleteMapper {
  static toEntity(po: Select): Athlete {
    return AthleteFactory.create({
      id: po.id,
      nickname: po.nickname,
      clubName: po.clubName,
      country: po.country,
      artPhotoUrlOrPath: po.artPhotoPath,
      userId: po.userId
    })
  }

  static toPO(athlete: Athlete): Insert {
    return {
      id: athlete.id.value,
      nickname: athlete.nickname?.content ?? null,
      clubName: athlete.clubName?.content ?? null,
      country: athlete.country?.isoAlpha2 ?? null,
      artPhotoPath: athlete.artPhoto?.path ?? null,
      userId: athlete.userId?.value ?? null
    }
  }
}
