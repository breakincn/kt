import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { WechatPassport } from '../../../../domain/model/wechat-passport.entity'
import { WechatPassportRepo } from '../../../../domain/port/wechat-passport.repo'
import { WechatPassportMapper } from '../mapper/wechat-passport.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { sql } from 'kysely'

@Injectable()
export class WechatPassportRepoImpl implements WechatPassportRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getPassportByOpenId(openId: string): Promise<WechatPassport | undefined> {
    const passportPO = await this.txHost.tx
      .selectFrom('wechat_passports')
      .where('openId', '=', openId)
      .selectAll()
      .executeTakeFirst()
    if (passportPO) {
      return WechatPassportMapper.toEntity(passportPO)
    }
  }
  async getPassportByUserId(userId: string): Promise<WechatPassport | undefined> {
    const passportPO = await this.txHost.tx
      .selectFrom('wechat_passports')
      .where('userId', '=', userId)
      .selectAll()
      .executeTakeFirst()
    if (passportPO) {
      return WechatPassportMapper.toEntity(passportPO)
    }
  }

  async save(passport: WechatPassport): Promise<void> {
    const passportPO = WechatPassportMapper.toPO(passport)
    await this.txHost.tx.insertInto('wechat_passports').values(passportPO).onDuplicateKeyUpdate(passportPO).execute()
  }

  async isPassportUnique(passport: WechatPassport, opt?: { exceptIds: string[] }): Promise<boolean> {
    const passportPO = WechatPassportMapper.toPO(passport)
    let query = this.txHost.tx.selectFrom('wechat_passports').selectAll()
    if (opt?.exceptIds) {
      query = query.where('userId', 'not in', opt.exceptIds)
    }
    if (passportPO.openId) {
      query = query.where('openId', '=', passportPO.openId)
    }
    if (passportPO.unionId) {
      query = query.where('unionId', '=', passportPO.unionId)
    }
    const result = await sql<{ isExists: number }>`select exists (${query}) as isExists`.execute(this.txHost.tx)
    return result.rows[0].isExists === 0
  }
}
