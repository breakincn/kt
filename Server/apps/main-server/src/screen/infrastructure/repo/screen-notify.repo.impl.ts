import { MyKyselyAdapter } from '../../../shared/schemas/kysely'
import { ScreenNotifyRepo } from './screen-notify.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class ScreenNotifyRepoImpl implements ScreenNotifyRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getMatchIdByTaskId(taskId: string): Promise<string | undefined> {
    const row = await this.txHost.tx
      .selectFrom('officiating_tasks')
      .innerJoin('officiating_publications', 'officiating_publications.id', 'officiating_tasks.publicationId')
      .select('officiating_publications.matchId as matchId')
      .where('officiating_tasks.id', '=', taskId)
      .executeTakeFirst()
    return row?.matchId
  }

  public async getMatchIdByPublicationId(publicationId: string): Promise<string | undefined> {
    const row = await this.txHost.tx
      .selectFrom('officiating_publications')
      .select('matchId')
      .where('id', '=', publicationId)
      .executeTakeFirst()
    return row?.matchId
  }

  public async getMatchIdByGroupId(groupId: string): Promise<string | undefined> {
    const row = await this.txHost.tx
      .selectFrom('groups')
      .innerJoin('phases', 'phases.id', 'groups.phaseId')
      .innerJoin('events', 'events.id', 'phases.eventId')
      .select('events.matchId as matchId')
      .where('groups.id', '=', groupId)
      .executeTakeFirst()
    return row?.matchId
  }

  public async getMatchIdByCorrectionCaseId(caseId: string): Promise<string | undefined> {
    const row = await this.txHost.tx
      .selectFrom('officiating_correction_cases')
      .select('matchId')
      .where('id', '=', caseId)
      .executeTakeFirst()
    return row?.matchId
  }

  public async getMatchIdByAdvancementMappingId(mappingId: string): Promise<string | undefined> {
    const row = await this.txHost.tx
      .selectFrom('officiating_advancement_mappings')
      .select('matchId')
      .where('id', '=', mappingId)
      .executeTakeFirst()
    return row?.matchId
  }
}
