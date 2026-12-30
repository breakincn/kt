import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { ParticipantQueryRepo } from './participant-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { sql } from 'kysely'

@Injectable()
export class ParticipantQueryRepoImpl implements ParticipantQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getParticipantsByEventId(eventId: string): Promise<any[]> {
    const sqlStr = sql`SELECT p.id, p.name, p.bibNo, p.isExempt, p.initialRank, p.type, p.representId, p.eventId, JSON_ARRAYAGG(JSON_OBJECT( 'nickname', a.nickname, 'athleteId', a.id, 'clubName', a.clubName, 'country', a.country, 'artPhoto', a.artPhotoPath, 'userId', a.userId )) AS athletes FROM participants AS p JOIN JSON_TABLE ( p.athletes, '$[*]' COLUMNS ( athleteId VARCHAR(40) PATH '$' ) ) AS ids JOIN athletes AS a ON ids.athleteId = a.id COLLATE utf8mb4_0900_ai_ci WHERE p.eventId = ${eventId} GROUP BY p.id;`
    const result = await sqlStr.execute(this.txHost.tx)
    return result.rows
  }

  public async getParticipantById(participantId: string): Promise<any> {
    const sqlStr = sql`SELECT p.id, p.name, p.bibNo, p.isExempt, p.initialRank, p.type, p.representId, p.eventId, JSON_ARRAYAGG(JSON_OBJECT( 'nickname', a.nickname, 'athleteId', a.id, 'clubName', a.clubName, 'country', a.country, 'artPhoto', a.artPhotoPath, 'userId', a.userId )) AS athletes FROM participants AS p JOIN JSON_TABLE ( p.athletes, '$[*]' COLUMNS ( athleteId VARCHAR(40) PATH '$' ) ) AS ids JOIN athletes AS a ON ids.athleteId = a.id COLLATE utf8mb4_0900_ai_ci WHERE p.id = ${participantId} GROUP BY p.id;`
    const result = await sqlStr.execute(this.txHost.tx)
    return result.rows[0]
  }
}
