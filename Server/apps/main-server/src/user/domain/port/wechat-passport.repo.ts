import { WechatPassport } from '../model/wechat-passport.entity'

export const WechatPassportRepo = Symbol('WechatPassportRepo')

export interface WechatPassportRepo {
  getPassportByOpenId(openId: string): Promise<WechatPassport | undefined>
  getPassportByUserId(userId: string): Promise<WechatPassport | undefined>
  save(passport: WechatPassport): Promise<void>
  isPassportUnique(passport: WechatPassport, opt?: { exceptIds: string[] }): Promise<boolean>
}
