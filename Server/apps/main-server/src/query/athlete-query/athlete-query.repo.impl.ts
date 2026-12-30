import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { AthleteQueryRepo } from './athlete-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class AthleteQueryRepoImpl implements AthleteQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getAthleteByUserId(userId: string) {
    const athlete = await this.txHost.tx
      .selectFrom('athletes')
      .selectAll()
      .where('userId', '=', userId)
      .executeTakeFirst()
    return athlete
  }
}
