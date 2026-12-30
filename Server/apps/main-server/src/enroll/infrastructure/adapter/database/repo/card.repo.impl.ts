import { json } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Card } from '../../../../domain/model/card.entity'
import { CardRepo } from '../../../../domain/port/card.repo'
import { CardMapper } from '../mapper/card.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class CardRepoImpl implements CardRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}
  async save(card: Card): Promise<void> {
    const cardPO = CardMapper.toPo(card)
    cardPO.idCardPhoto = json(cardPO.idCardPhoto) as any
    cardPO.insurance = json(cardPO.insurance) as any
    await this.txHost.tx.insertInto('cards').values(cardPO).onDuplicateKeyUpdate(cardPO).execute()
  }

  async getCardByUserId(userId: string): Promise<Card | undefined> {
    const card = await this.txHost.tx.selectFrom('cards').where('userId', '=', userId).selectAll().executeTakeFirst()
    return card ? CardMapper.toEntity(card) : undefined
  }
}
