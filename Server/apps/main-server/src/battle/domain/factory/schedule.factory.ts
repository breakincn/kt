import { Match } from '../../../manage/domain/model/match.entity'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { RunningStatusEnum } from '../../type/running-status.enum'
import { MatchSchedule } from '../model/match-schedule/match-schedule.entity'
import { Unit } from '../model/match-schedule/unit.entity'
import { RunningStatus } from '../model/running-status.vo'
import { Injectable } from '@nestjs/common'

@Injectable()
export class ScheduleFactory {
  constructor() {}

  public static create(id: string | null, status: RunningStatusEnum, match: Match, units: Unit[]) {
    return new MatchSchedule(id ? new ID(id) : ID.generate(), new RunningStatus(status), match, units)
  }

  public create(match: Match) {
    return ScheduleFactory.create(null, RunningStatusEnum.NEW, match, [])
  }
}
