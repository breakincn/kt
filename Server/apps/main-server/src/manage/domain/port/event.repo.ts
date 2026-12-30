import { Event } from '../model/event.entity'

export const EventRepo = Symbol('EventRepo')

export interface EventRepo {
  save(event: Event): Promise<void>
  delete(event: Event): Promise<void>
  getEventById(eventId: string): Promise<Event | undefined>
  getEventByIdAndTenantId(eventId: string, tenantId: string): Promise<Event | undefined>
  getEventsByMatchId(matchId: string): Promise<Event[]>
}
