import { EventQueryRepo } from './event-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class EventQueryService {
  constructor(@Inject(EventQueryRepo) private readonly eventQueryRepo: EventQueryRepo) {}

  async getEventsOfMatch(matchId: string) {
    const result = await this.eventQueryRepo.getEventsOfMatch(matchId)
    return result.map((event) => ({
      id: event.id,
      name: event.name,
      status: event.status,
      type: event.type,
      style: event.style,
      bibNo: event.bibNoSpec
    }))
  }

  async getEvent(eventId: string) {
    const result = await this.eventQueryRepo.getEvent(eventId)
    if (!result) {
      return null
    }
    return {
      id: result.id,
      name: result.name,
      status: result.status,
      type: result.type,
      style: result.style,
      bibNoSpec: result.bibNoSpec
    }
  }
}
