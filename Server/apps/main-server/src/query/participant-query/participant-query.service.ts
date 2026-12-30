import { Photo } from '../../shared/ddd/value-objects/photo.vo'
import { ParticipantQueryRepo } from './participant-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class ParticipantQueryService {
  constructor(@Inject(ParticipantQueryRepo) private readonly participantQueryRepo: ParticipantQueryRepo) {}

  public async getParticipantsByEventId(eventId: string): Promise<any[]> {
    const participants = await this.participantQueryRepo.getParticipantsByEventId(eventId)
    participants.forEach((participant) => {
      participant.isExempt = !!participant.isExempt
      participant.athletes.forEach((athlete: any) => {
        athlete.artPhoto = athlete.artPhoto ? Photo.fullUrl(athlete.artPhoto) : null
      })
    })
    return participants
  }

  public async getParticipantById(participantId: string): Promise<any[]> {
    const participant = await this.participantQueryRepo.getParticipantById(participantId)
    participant.isExempt = !!participant.isExempt
    participant.athletes.forEach((athlete: any) => {
      athlete.artPhoto = athlete.artPhoto ? Photo.fullUrl(athlete.artPhoto) : null
    })
    return participant
  }
}
