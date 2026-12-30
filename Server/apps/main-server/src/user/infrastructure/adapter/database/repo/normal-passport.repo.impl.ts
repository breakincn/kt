import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { NormalPassport } from '../../../../domain/model/normal-passport.entity'
import { NormalPassportRepo } from '../../../../domain/port/normal-passport.repo'
import { NormalPassportMapper } from '../mapper/normal-passport.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { sql } from 'kysely'

@Injectable()
export class NormalPassportRepoImpl implements NormalPassportRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getPassportByUserId(userId: string): Promise<NormalPassport | undefined> {
    const passportPO = await this.txHost.tx
      .selectFrom('normal_passports')
      .where('userId', '=', userId)
      .selectAll()
      .executeTakeFirst()
    if (passportPO) {
      return NormalPassportMapper.toEntity(passportPO)
    }
  }

  async getPassportByAccount(account: string): Promise<NormalPassport | undefined> {
    const passportPO = await this.txHost.tx
      .selectFrom('normal_passports')
      .where('username', '=', account)
      .selectAll()
      .executeTakeFirst()
    if (passportPO) {
      return NormalPassportMapper.toEntity(passportPO)
    }
  }

  async save(passport: NormalPassport): Promise<void> {
    const passportPO = NormalPassportMapper.toPO(passport)
    const sql = this.txHost.tx.insertInto('normal_passports').values(passportPO).onDuplicateKeyUpdate(passportPO)
    await sql.execute()
  }

  async isPassportUnique(passport: NormalPassport, opt?: { exceptIds: string[] }): Promise<boolean> {
    const passportPO = NormalPassportMapper.toPO(passport)
    let query = this.txHost.tx.selectFrom('normal_passports').selectAll()
    if (opt?.exceptIds) {
      query = query.where('userId', 'not in', opt.exceptIds)
    }
    if (passportPO.username) {
      query = query.where('username', '=', passportPO.username)
    }
    if (passportPO.email) {
      query = query.where('email', '=', passportPO.email)
    }
    if (passportPO.phone) {
      query = query.where('phone', '=', passportPO.phone)
    }
    const sqlStr = sql<{ isExists: number }>`select exists (${query}) as isExists`
    const result = await sqlStr.execute(this.txHost.tx)
    return result.rows[0].isExists === 0
  }
}
