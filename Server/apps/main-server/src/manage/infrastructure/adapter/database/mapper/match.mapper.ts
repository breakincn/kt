import { matches } from '../../../../../shared/schemas/management.schema'
import { MatchFactory } from '../../../../domain/factory/match.factory'
import { Match } from '../../../../domain/model/match.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof matches>>
type Insert = Insertable<Kyselify<typeof matches>>

export class MatchMapper {
  static toEntity(po: Select): Match {
    return MatchFactory.create({
      id: po.id,
      name: po.name,
      status: po.status,
      visualUrlOrPath: po.visualPath ? po.visualPath : null,
      competitionStartFrom: po.competitionStartFrom,
      competitionEndAt: po.competitionEndAt,
      location: po.location,
      seasonId: po.seasonId ?? null,
      tenantId: po.tenantId
    })
  }

  static toPO(match: Match): Insert {
    return {
      id: match.id.value,
      name: match.name.content,
      visualPath: match.visual ? match.visual.path : null,
      competitionStartFrom: match.competitionDate.startFrom,
      competitionEndAt: match.competitionDate.endAt,
      status: match.status.name,
      location: match.location
        ? {
            coordinate: match.location.coordinate
              ? {
                  latitude: match.location.coordinate.latitude,
                  longitude: match.location.coordinate.longitude
                }
              : null,
            address: match.location.address.content,
            // 未使用结构化地址的旧记录不落这几个键，保持原 JSON 结构
            ...(match.location.region
              ? {
                  province: match.location.region.province,
                  city: match.location.region.city,
                  district: match.location.region.district,
                  detail: match.location.region.detail
                }
              : {})
          }
        : null,
      tenantId: match.tenantId.value,
      seasonId: match.seasonId ? match.seasonId.value : null
    }
  }
}
