import { NormalPassport } from '../model/normal-passport.entity'

export const NormalPassportRepo = Symbol('NormalPassportRepo')

export interface NormalPassportRepo {
  getPassportByUserId(userId: string): Promise<NormalPassport | undefined>
  getPassportByAccount(account: string): Promise<NormalPassport | undefined>
  save(passport: NormalPassport): Promise<void>
  isPassportUnique(passport: NormalPassport, opt?: { exceptIds: string[] }): Promise<boolean>
}
