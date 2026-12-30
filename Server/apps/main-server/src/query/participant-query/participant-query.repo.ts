export const ParticipantQueryRepo = Symbol('ParticipantQueryRepo')

export interface ParticipantQueryRepo {
  getParticipantsByEventId(eventId: string): Promise<any[]>
  getParticipantById(participantId: string): Promise<any>
}
