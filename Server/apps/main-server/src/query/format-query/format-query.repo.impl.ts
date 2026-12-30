import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { FormatQueryRepo } from './format-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class FormatQueryRepoImpl implements FormatQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getFormatByEventId(eventId: string) {
    const query = this.txHost.tx.selectFrom('formats').selectAll().where('eventId', '=', eventId)

    return await query.executeTakeFirst()
  }

  public async getPhasesByFormatId(formatId: string) {
    const query = this.txHost.tx
      .selectFrom('phases')
      .select(['id', 'name', 'type', 'schema'])
      .where('formatId', '=', formatId)
      .orderBy('index')
    return await query.execute()
  }
}
