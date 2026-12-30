import { json } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Event } from '../../../../domain/model/event.entity'
import { EventRepo } from '../../../../domain/port/event.repo'
import { EventMapper } from '../mapper/event.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class EventRepoImpl implements EventRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async save(event: Event): Promise<void> {
    const eventPO = EventMapper.toPO(event)
    eventPO.bibNoSpec = json(eventPO.bibNoSpec) as any
    const sql = this.txHost.tx.insertInto('events').values(eventPO).onDuplicateKeyUpdate(eventPO)
    await sql.execute()
  }

  async getEventById(eventId: string): Promise<Event | undefined> {
    const sql = this.txHost.tx.selectFrom('events').where('id', '=', eventId).selectAll()
    const eventPO = await sql.executeTakeFirst()
    if (eventPO) {
      return EventMapper.toEntity(eventPO)
    }
  }

  async getEventByIdAndTenantId(eventId: string, tenantId: string): Promise<Event | undefined> {
    const sql = this.txHost.tx
      .selectFrom('events')
      .where('id', '=', eventId)
      .where('tenantId', '=', tenantId)
      .selectAll()
    const eventPO = await sql.executeTakeFirst()
    if (eventPO) {
      return EventMapper.toEntity(eventPO)
    }
  }

  async getEventsByMatchId(matchId: string): Promise<Event[]> {
    const sql = this.txHost.tx.selectFrom('events').where('matchId', '=', matchId).selectAll()
    const eventPOs = await sql.execute()
    return eventPOs.map((po) => EventMapper.toEntity(po))
  }

  async delete(event: Event): Promise<void> {
    const eventPO = EventMapper.toPO(event)
    await this.txHost.tx.deleteFrom('events').where('id', '=', eventPO.id).execute()
  }
}
