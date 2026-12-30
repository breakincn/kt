import { PlayerCreatedEvent } from '../../../user/domain/event/player-created.event'
import { AthleteService } from '../../application/service/athlete.service'
import { EventsHandler, IEventHandler } from '@nestjs/cqrs'

@EventsHandler(PlayerCreatedEvent)
export class PlayerCreatedEventHandler implements IEventHandler<PlayerCreatedEvent> {
  constructor(private readonly athleteService: AthleteService) {}

  handle(event: PlayerCreatedEvent) {
    this.athleteService.createAthlete(event.playerUserId, {
      nickname: null,
      clubName: null,
      country: null,
      artPhotoUrlOrPath: null
    })
  }
}
