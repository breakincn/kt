import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { CodePassport } from '../../../../domain/model/code-passport.entity'
import { CodePassportRepo } from '../../../../domain/port/code-passport.repo'
import { CodePassportMapper } from '../mapper/code-passport.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { sql } from 'kysely'

@Injectable()
export class CodePassportRepoImpl implements CodePassportRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getPassportByCode(code: string): Promise<CodePassport | undefined> {
    const passportPO = await this.txHost.tx
      .selectFrom('code_passports')
      .where('code', '=', code)
      .selectAll()
      .executeTakeFirst()
    if (passportPO) {
      return CodePassportMapper.toEntity(passportPO)
    }
  }

  async save(passport: CodePassport): Promise<void> {
    const passportPO = CodePassportMapper.toPO(passport)
    await this.txHost.tx.insertInto('code_passports').values(passportPO).onDuplicateKeyUpdate(passportPO).execute()
  }

  async isCodeUnique(code: string): Promise<boolean> {
    const result = await sql<{ isExists: number }>`
      select exists (select 1 from code_passports where code = ${code}) as isExists`.execute(this.txHost.tx)
    return result.rows[0].isExists === 0
  }
}
