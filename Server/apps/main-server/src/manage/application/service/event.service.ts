import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { EventFactory } from '../../domain/factory/event.factory'
import { EventRepo } from '../../domain/port/event.repo'
import { DanceStyleEnum } from '../../types/dance-style.enum'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class EventService {
  constructor(
    private readonly eventFactory: EventFactory,
    @Inject(EventRepo) private readonly eventRepo: EventRepo
  ) {}

  public async createEvent(
    tenantId: string,
    matchId: string,
    props: {
      name: string
      style: DanceStyleEnum
      bibNoSpec: { prefix: string | null; suffix: string | null; startNo: number; endNo: number }
      type: string
    }
  ) {
    const newEvent = await this.eventFactory.create(tenantId, matchId, props)
    await this.eventRepo.save(newEvent)
  }

  public async changeName(tenantId: string, eventId: string, name: string) {
    const event = await this.eventRepo.getEventByIdAndTenantId(eventId, tenantId)
    if (!event) throw new NoPermissionToAccessResourceException()
    event.changeNameTo(name)
    await this.eventRepo.save(event)
  }

  public async changeType(tenantId: string, eventId: string, type: string) {
    const event = await this.eventRepo.getEventByIdAndTenantId(eventId, tenantId)
    if (!event) throw new NoPermissionToAccessResourceException()
    event.changeTypeTo(type)
    await this.eventRepo.save(event)
  }

  public async deleteEvent(tenantId: string, eventId: string) {
    const event = await this.eventRepo.getEventByIdAndTenantId(eventId, tenantId)
    if (!event) throw new NoPermissionToAccessResourceException()
    await this.eventRepo.delete(event)
  }
}
