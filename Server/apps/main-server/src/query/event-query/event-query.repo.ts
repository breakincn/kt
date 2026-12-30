import { EventQuery } from '../query-type'

export const EventQueryRepo = Symbol('EventQueryRepo')
export interface EventQueryRepo {
  getEventsOfMatch(matchId: string): Promise<EventQuery[]>
  getEvent(eventId: string): Promise<EventQuery | undefined>
}
