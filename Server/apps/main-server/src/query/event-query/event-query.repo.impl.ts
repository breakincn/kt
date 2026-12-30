import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { EventQueryRepo } from './event-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class EventQueryRepoImpl implements EventQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getEventsOfMatch(matchId: string) {
    const sql = this.txHost.tx.selectFrom('events').where('matchId', '=', matchId).selectAll()
    const result = await sql.execute()
    return result
  }

  async getEvent(eventId: string) {
    const sql = this.txHost.tx.selectFrom('events').where('id', '=', eventId).selectAll()
    const result = await sql.executeTakeFirst()
    return result
  }
}
