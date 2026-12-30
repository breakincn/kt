import { MatchCreatedEvent } from '../../../manage/domain/event/match-created.event'
import { ArenaService } from '../../application/service/arena.service'
import { EventsHandler, IEventHandler } from '@nestjs/cqrs'

@EventsHandler(MatchCreatedEvent)
export class MatchCreatedEventHandler implements IEventHandler<MatchCreatedEvent> {
  constructor(private readonly arenaService: ArenaService) {}

  handle(event: MatchCreatedEvent) {
    this.arenaService.createArena(event.matchId)
  }
}
