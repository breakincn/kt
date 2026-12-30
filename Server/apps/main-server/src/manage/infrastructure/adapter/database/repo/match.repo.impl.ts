import { json } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Match } from '../../../../domain/model/match.entity'
import { MatchRepo } from '../../../../domain/port/match.repo'
import { MatchMapper } from '../mapper/match.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class MatchRepoImpl implements MatchRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async save(match: Match): Promise<void> {
    const matchPO = MatchMapper.toPO(match)
    matchPO.location = json(matchPO.location) as any
    await this.txHost.tx.insertInto('matches').values(matchPO).onDuplicateKeyUpdate(matchPO).execute()
  }

  async delete(match: Match): Promise<void> {
    await this.txHost.tx.deleteFrom('matches').where('id', '=', match.id.value).execute()
  }

  async getMatchById(id: string): Promise<Match | undefined> {
    const query = this.txHost.tx.selectFrom('matches').selectAll().where('id', '=', id)
    const matchPO = await query.executeTakeFirst()
    if (matchPO) {
      return MatchMapper.toEntity(matchPO)
    }
  }

  async getMatchByIdAndTenantId(matchId: string, tenantId: string): Promise<Match | undefined> {
    const query = this.txHost.tx
      .selectFrom('matches')
      .selectAll()
      .where('id', '=', matchId)
      .where('tenantId', '=', tenantId)
    const matchPO = await query.executeTakeFirst()
    if (matchPO) {
      return MatchMapper.toEntity(matchPO)
    }
  }

  async getMatchThroughEventId(eventId: string): Promise<Match | undefined> {
    const query = this.txHost.tx
      .selectFrom('matches')
      .selectAll()
      .leftJoin('events', 'matches.id', 'events.matchId')
      .where('events.id', '=', eventId)
    const matchPO = await query.executeTakeFirst()
    if (matchPO) {
      return MatchMapper.toEntity(matchPO)
    }
  }
}
