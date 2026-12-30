import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { CardQueryRepo } from './card-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class CardQueryRepoImpl implements CardQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getCardByUserId(userId: string) {
    const card = await this.txHost.tx
      .selectFrom('cards')
      .innerJoin('athletes', 'cards.userId', 'athletes.userId')
      .where('cards.userId', '=', userId)
      .selectAll('cards')
      .select(['athletes.id as athleteId'])
      .executeTakeFirst()
    return card
  }
}
