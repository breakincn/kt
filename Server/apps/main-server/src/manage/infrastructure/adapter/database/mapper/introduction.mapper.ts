import { introductions } from '../../../../../shared/schemas/management.schema'
import { IntroductionFactory } from '../../../../domain/factory/introduction.factory'
import { Introduction } from '../../../../domain/model/introduction.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof introductions>>
type Insert = Insertable<Kyselify<typeof introductions>>

export class IntroductionMapper {
  static toEntity(po: Select): Introduction {
    return IntroductionFactory.create({
      content: po.content,
      type: po.type,
      ownerId: po.ownerId
    })
  }
  static toPO(introduction: Introduction): Insert {
    return {
      content: introduction.content,
      type: introduction.type.name,
      ownerId: introduction.ownerId.value
    }
  }
}
