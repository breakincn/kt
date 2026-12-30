import { cards } from '../../../../../shared/schemas'
import { CardFactory } from '../../../../domain/factory/card.factory'
import { Card } from '../../../../domain/model/card.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof cards>>
type Insert = Insertable<Kyselify<typeof cards>>

export class CardMapper {
  static toEntity(po: Select): Card {
    return CardFactory.create({
      id: po.id,
      name: po.name,
      phone: po.phone,
      idCard: po.idCard,
      idCardPhoto: po.idCardPhoto,
      insurance: po.insurance,
      emergency: po.emergency,
      userId: po.userId
    })
  }

  static toPo(entity: Card): Insert {
    return {
      id: entity.id.value,
      name: entity.name ? entity.name.content : null,
      phone: entity.phone ? entity.phone.number : null,
      idCard: entity.idCard ? entity.idCard.identity.identityCardNumber : null,
      idCardPhoto: entity.idCardPhoto ? entity.idCardPhoto.map((photo) => photo.path) : null,
      insurance: entity.insurance ? entity.insurance.map((photo) => photo.path) : null,
      emergency: entity.emergency ? entity.emergency.number : null,
      userId: entity.userId.value
    }
  }
}
