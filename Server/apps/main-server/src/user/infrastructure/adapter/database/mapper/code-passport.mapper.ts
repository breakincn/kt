import { codePassports } from '../../../../../shared/schemas/user.schema'
import { CodePassportFactory } from '../../../../domain/factory/code-passport.factory'
import { CodePassport } from '../../../../domain/model/code-passport.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof codePassports>>
type Insert = Insertable<Kyselify<typeof codePassports>>

export class CodePassportMapper {
  static toEntity(po: Select): CodePassport {
    return CodePassportFactory.create({
      code: po.code,
      userId: po.userId
    })
  }

  static toPO(passport: CodePassport): Insert {
    return {
      code: passport.code,
      userId: passport.userId.value
    }
  }
}
