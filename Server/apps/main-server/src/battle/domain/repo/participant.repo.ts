import { Event } from '../../../manage/domain/model/event.entity'
import { Participant } from '../model/participant.entity'

export const ParticipantRepo = Symbol('ParticipantRepo')

export interface ParticipantRepo {
  save(participants: Participant[]): Promise<void>
  getParticipantById(participantId: string): Promise<Participant | undefined>
  getParticipantsByIds(participantIds: string[]): Promise<Participant[]>
  getParticipantsByEvent(event: Event): Promise<Participant[]>
}
