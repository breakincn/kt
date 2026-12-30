import { ApplicationsCheckedInEvent } from '../../../enroll/application/event/applications-checked-in.event'
import { ParticipantService } from '../../application/service/participant.service'
import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'

@Injectable()
export class ApplicationCheckedInListener {
  constructor(private readonly participantService: ParticipantService) {}

  @OnEvent(ApplicationsCheckedInEvent.NAME)
  async handleApplicationsCheckedIn(payload: ApplicationsCheckedInEvent) {
    const applications = payload.applications
    const eventId = payload.eventId
    await this.participantService.createParticipants(applications, eventId)
  }
}
