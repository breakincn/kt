import { IDCard } from '../../../shared/ddd/value-objects/id-card.vo'
import { Phone } from '../../../shared/ddd/value-objects/phone.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { CardFactory } from '../../domain/factory/card.factory'
import { CardRepo } from '../../domain/port/card.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class CardService {
  constructor(
    @Inject(CardRepo) private readonly cardRepo: CardRepo,
    private readonly cardFactory: CardFactory
  ) {}

  public async modify(
    userId: string,
    props: {
      name: string | null
      phone: string | null
      idCard: string | null
      idCardPhoto: string[] | null
      insurance: string[] | null
      emergency: string | null
    }
  ) {
    let card = await this.cardRepo.getCardByUserId(userId)
    if (!card) {
      card = await this.cardFactory.create({ userId, ...props })
    } else {
      card.name = props.name ? new Text(props.name) : null
      card.phone = props.phone ? new Phone(props.phone) : null
      card.idCard = props.idCard ? new IDCard(props.idCard) : null
      card.idCardPhoto = props.idCardPhoto ? props.idCardPhoto.map((photo) => new Photo(photo)) : null
      card.insurance = props.insurance ? props.insurance.map((photo) => new Photo(photo)) : null
      card.emergency = props.emergency ? new Phone(props.emergency) : null
    }
    await this.cardRepo.save(card)

    return card
  }
}
