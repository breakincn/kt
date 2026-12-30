import { wechatPassports } from '../../../../../shared/schemas/user.schema'
import { WechatPassportFactory } from '../../../../domain/factory/wechat-passport.factory'
import { WechatPassport } from '../../../../domain/model/wechat-passport.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof wechatPassports>>
type Insert = Insertable<Kyselify<typeof wechatPassports>>

export class WechatPassportMapper {
  static toEntity(po: Select): WechatPassport {
    return WechatPassportFactory.create({
      openId: po.openId,
      unionId: po.unionId,
      sessionKey: po.sessionKey,
      userId: po.userId
    })
  }

  static toPO(passport: WechatPassport): Insert {
    return {
      openId: passport.openId,
      unionId: passport.unionId,
      sessionKey: passport.sessionKey,
      userId: passport.userId.value
    }
  }
}
