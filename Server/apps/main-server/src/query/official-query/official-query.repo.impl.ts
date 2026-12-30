import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { OfficialQueryRepo } from './official-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class OfficialQueryRepoImpl implements OfficialQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getOfficialsOfMatch(matchId: string) {
    const sql = this.txHost.tx
      .selectFrom('officials')
      .leftJoin('code_passports', 'officials.userId', 'code_passports.userId')
      .where('matchId', '=', matchId)
      .selectAll('officials')
      .select('code_passports.code as loginCode')
    const result = await sql.execute()
    return result
  }
}
