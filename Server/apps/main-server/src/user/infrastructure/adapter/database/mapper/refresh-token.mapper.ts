import { refreshTokens } from '../../../../../shared/schemas/user.schema'
import { RefreshTokenFactory } from '../../../../domain/factory/refresh-token.factory'
import { RefreshToken } from '../../../../domain/model/refresh-token.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof refreshTokens>>
type Insert = Insertable<Kyselify<typeof refreshTokens>>

export class RefreshTokenMapper {
  static toEntity(po: Select): RefreshToken {
    return RefreshTokenFactory.create({
      token: po.token,
      platform: po.platform,
      userId: po.userId
    })
  }

  static toPO(refreshToken: RefreshToken): Insert {
    return {
      token: refreshToken.token,
      platform: refreshToken.platform.type,
      userId: refreshToken.userId.value
    }
  }
}
