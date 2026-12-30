import { Event } from '../../../manage/domain/model/event.entity'
import { Match } from '../../../manage/domain/model/match.entity'
import { Format } from '../model/phase/format.entity'

export const FormatRepo = Symbol('FormatRepo')

export interface FormatRepo {
  getFormatByEvent(event: Event): Promise<Format | undefined>
  getFormatByEventId(eventId: string): Promise<Format | undefined>
  getFormatsThroughMatch(match: Match): Promise<Format[]>
  save(format: Format): Promise<void>
}
