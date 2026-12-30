import { Factory } from '../../../shared/ddd/factory/factory'
import { IDCard } from '../../../shared/ddd/value-objects/id-card.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Phone } from '../../../shared/ddd/value-objects/phone.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { Card } from '../model/card.entity'
import { Injectable } from '@nestjs/common'

class CardBuilder extends Factory<Card> {
  constructor(entity: Card, businessValidators: any[] = []) {
    super(entity, businessValidators)
  }
}

@Injectable()
export class CardFactory {
  constructor() {}

  static create(props: {
    id: string | null
    name: string | null
    phone: string | null
    idCard: string | null
    idCardPhoto: string[] | null
    insurance: string[] | null
    emergency: string | null
    userId: string
  }) {
    const card = new Card({
      id: props.id ? new ID(props.id) : ID.generate(),
      name: props.name ? new Text(props.name) : null,
      phone: props.phone ? new Phone(props.phone) : null,
      idCard: props.idCard ? new IDCard(props.idCard) : null,
      idCardPhoto: props.idCardPhoto ? props.idCardPhoto.map((photo) => new Photo(photo)) : null,
      insurance: props.insurance ? props.insurance.map((photo) => new Photo(photo)) : null,
      emergency: props.emergency ? new Phone(props.emergency) : null,
      userId: new ID(props.userId)
    })
    return card
  }

  public async create(props: {
    name: string | null
    phone: string | null
    idCard: string | null
    idCardPhoto: string[] | null
    insurance: string[] | null
    emergency: string | null
    userId: string
  }) {
    const card = CardFactory.create({ id: null, ...props })
    return await new CardBuilder(card).build()
  }
}
