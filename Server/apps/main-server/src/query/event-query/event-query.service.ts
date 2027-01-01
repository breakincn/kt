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
      // 列表接口历史上叫 bibNo，详情接口叫 bibNoSpec；两个都返回，前端不用再按接口区分
      bibNo: event.bibNoSpec,
      bibNoSpec: event.bibNoSpec,
      matchId: event.matchId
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
      bibNo: result.bibNoSpec,
      bibNoSpec: result.bibNoSpec,
      matchId: result.matchId
    }
  }
}
