import { officials } from '../../../../../shared/schemas/management.schema'
import { OfficialFactory } from '../../../../domain/factory/official.factory'
import { Official } from '../../../../domain/model/official.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof officials>>
type Insert = Insertable<Kyselify<typeof officials>>

export class OfficialMapper {
  static toPO(official: Official): Insert {
    return {
      id: official.id.value,
      name: official.name.content,
      title: official.title?.content ?? null,
      country: official.country.isoAlpha2,
      functionType: official.functionType.name,
      avatarPath: official.avatar?.path ?? null,
      matchId: official.matchId.value,
      tenantId: official.tenantId.value,
      userId: official.userId?.value ?? null
    }
  }

  static toEntity(po: Select): Official {
    return OfficialFactory.create({
      id: po.id,
      name: po.name,
      title: po.title,
      type: po.functionType,
      country: po.country,
      pathOrUrl: po.avatarPath,
      matchId: po.matchId,
      tenantId: po.tenantId,
      userId: po.userId
    })
  }
}
