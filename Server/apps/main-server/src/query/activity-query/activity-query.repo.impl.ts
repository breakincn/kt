import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { ActivityQueryRepo } from './activity-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { jsonObjectFrom } from 'kysely/helpers/mysql'

@Injectable()
export class ActivityQueryRepoImpl implements ActivityQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getActivityById(activityId: string) {
    const sql = this.txHost.tx.selectFrom('activities').selectAll().where('activities.id', '=', activityId)
    const spec = await sql.executeTakeFirst()
    return spec
  }

  async getActivitiesThroughMatchId(matchId: string) {
    const sql = this.txHost.tx
      .selectFrom('activities')
      .select([
        'activities.id',
        'activities.inputFields',
        'activities.maxNumOfApps',
        'activities.payment',
        'activities.remark',
        'activities.requirement',
        'activities.uploadFields',
        'activities.registrationStartFrom',
        'activities.registrationEndAt',
        'activities.checkInStartFrom',
        'activities.checkInEndAt'
      ])
      .select((eb) => [
        jsonObjectFrom(
          eb
            .selectFrom('events')
            .select(['events.id', 'events.name', 'events.style', 'events.type'])
            .whereRef('events.id', '=', 'activities.eventId')
        ).as('event')
      ])
      .leftJoin('events', 'events.id', 'activities.eventId')
      .where('events.matchId', '=', matchId)

    const result = await sql.execute()
    return result
  }
}
