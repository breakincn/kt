import { normalPassports } from '../../../../../shared/schemas/user.schema'
import { NormalPassportFactory } from '../../../../domain/factory/normal-passport.factory'
import { NormalPassport } from '../../../../domain/model/normal-passport.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof normalPassports>>
type Insert = Insertable<Kyselify<typeof normalPassports>>

export class NormalPassportMapper {
  static toEntity(po: Select): NormalPassport {
    return NormalPassportFactory.create({
      username: po.username,
      email: po.email,
      phone: po.phone,
      password: po.password,
      userId: po.userId
    })
  }

  static toPO(passport: NormalPassport): Insert {
    return {
      username: passport.username.value,
      email: passport.email?.address ?? null,
      phone: passport.phone?.number ?? null,
      password: passport.password.hashedPasswordStr,
      userId: passport.userId.value
    }
  }
}
