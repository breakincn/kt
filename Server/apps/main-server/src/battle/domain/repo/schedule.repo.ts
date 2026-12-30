import { Match } from '../../../manage/domain/model/match.entity'
import { MatchSchedule } from '../model/match-schedule/match-schedule.entity'

export const MatchScheduleRepo = Symbol('MatchScheduleRepo')

export interface MatchScheduleRepo {
  getScheduleByMatch(match: Match): Promise<MatchSchedule | undefined>
  save(schedule: MatchSchedule): Promise<void>
}
