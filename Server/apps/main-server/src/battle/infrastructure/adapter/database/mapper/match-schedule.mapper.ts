import { Match } from '../../../../../manage/domain/model/match.entity'
import { schedules, units } from '../../../../../shared/schemas'
import { ScheduleFactory } from '../../../../domain/factory/schedule.factory'
import { MatchSchedule } from '../../../../domain/model/match-schedule/match-schedule.entity'
import { UnitMapper } from './unit.mapper'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type ScheduleSelect = Selectable<Kyselify<typeof schedules>>
type UnitSelect = Selectable<Kyselify<typeof units>>

type Insert = Insertable<Kyselify<typeof schedules>>

export class MatchScheduleMapper {
  public static toEntity(match: Match, schedulePO: ScheduleSelect, unitPOs: UnitSelect[]): MatchSchedule {
    const units = unitPOs.map(UnitMapper.toEntity)
    return ScheduleFactory.create(schedulePO.id, schedulePO.status, match, units)
  }

  public static toPO(entity: MatchSchedule): Insert {
    return {
      id: entity.id.value,
      status: entity.status.name,
      matchId: entity.match.id.value
    }
  }
}
