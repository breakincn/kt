import { json } from '../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { ApplicationQueryRepo } from './application-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { sql } from 'kysely'
import { jsonObjectFrom } from 'kysely/helpers/mysql'

@Injectable()
export class ApplicationQueryRepoImpl implements ApplicationQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getApplicationsSubmitByUser(userId: string): Promise<any> {
    const sql = this.txHost.tx
      .selectFrom('applications')
      .select(['id', 'state', 'bibNo', 'type', 'name', 'phone', 'createdAt', 'updatedAt'])
      .select((eb) => [
        jsonObjectFrom(
          eb
            .selectFrom('activities')
            .select(['eventId'])
            .select((eb) => [
              jsonObjectFrom(
                eb
                  .selectFrom('events')
                  .select(['name', 'type', 'style'])
                  .select((eb) => [
                    jsonObjectFrom(
                      eb
                        .selectFrom('matches')
                        .select(['name', 'visualPath'])
                        .whereRef('events.matchId', '=', 'matches.id')
                    ).as('match')
                  ])
                  .whereRef('activities.eventId', '=', 'events.id')
              ).as('event')
            ])
            .whereRef('activities.id', '=', 'applications.activityId')
        ).as('activity')
      ])
      .where('applications.userId', '=', userId)
    return await sql.execute()
  }

  public async getApplicationsHasUser(userId: string): Promise<any> {
    const athlete = await this.getAthleteByUserId(userId)
    if (!athlete) throw new Error('athlete not found')
    const athleteId = athlete.id
    // const query = await sql<
    //   Selectable<Kyselify<typeof applications>>
    // >`select * from applications where JSON_CONTAINS(profiles, ${json({ athleteId })}, '$')`

    const query = this.txHost.tx
      .selectFrom('applications')
      .select(['id', 'state', 'bibNo', 'type', 'name', 'phone', 'createdAt', 'updatedAt'])
      .select((eb) => [
        jsonObjectFrom(
          eb
            .selectFrom('activities')
            .select(['eventId'])
            .select((eb) => [
              jsonObjectFrom(
                eb
                  .selectFrom('events')
                  .select(['name', 'type', 'style'])
                  .select((eb) => [
                    jsonObjectFrom(
                      eb
                        .selectFrom('matches')
                        .select(['name', 'visualPath', 'location', 'competitionStartFrom', 'competitionEndAt'])
                        .whereRef('events.matchId', '=', 'matches.id')
                    ).as('match')
                  ])
                  .whereRef('activities.eventId', '=', 'events.id')
              ).as('event')
            ])
            .whereRef('activities.id', '=', 'applications.activityId')
        ).as('activity')
      ])
      .where(sql`JSON_CONTAINS(profiles, ${json({ athleteId })}, '$')`, '=', true)
    // .where(sql`JSON_CONTAINS(profiles, ${json({ athleteId })}, '$')`)

    return await query.execute()
  }

  public async getApplicationsByActivityId(activityId: string): Promise<any> {
    const sqlStr = sql<any>`SELECT a.id, a.activityId, a.type, a.name, a.phone, a.state, a.bibNo, a.createdAt, a.updatedAt, JSON_ARRAYAGG( JSON_MERGE_PRESERVE( profiles.profile, JSON_OBJECT( 'athlete', JSON_OBJECT( 'nickname', a2.nickname, 'athleteId', a2.id, 'clubName', a2.clubName, 'country', a2.country, 'artPhoto', a2.artPhotoPath )))) as profile FROM applications AS a JOIN JSON_TABLE(a.profiles, '$[*]' COLUMNS (athleteId VARCHAR(40) PATH '$.athleteId', profile JSON PATH '$')) AS profiles JOIN athletes AS a2 ON profiles.athleteId = a2.id COLLATE utf8mb4_0900_ai_ci WHERE a.activityId = ${activityId} GROUP BY a.id`
    const result = await sqlStr.execute(this.txHost.tx)
    return result.rows
  }

  public async getApplicationById(id: string): Promise<any> {
    return await this.txHost.tx
      .selectFrom('applications')
      .selectAll()
      .where('applications.id', '=', id)
      .executeTakeFirst()
  }

  private async getAthleteByUserId(userId: string) {
    const sql = this.txHost.tx.selectFrom('athletes').selectAll().where('athletes.userId', '=', userId)
    return await sql.executeTakeFirst()
  }
}
