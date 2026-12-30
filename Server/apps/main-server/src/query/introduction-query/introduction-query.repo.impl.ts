import { IntroductionTypeEnum } from '../../manage/types/introduction-type.enum'
import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { IntroductionQueryRepo } from './introduction-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class IntroductionQueryRepoImpl implements IntroductionQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getIntroduction(queryObject: { type: IntroductionTypeEnum; ownerId: string }) {
    const introduction = await this.txHost.tx
      .selectFrom('introductions')
      .where('type', '=', queryObject.type)
      .where('ownerId', '=', queryObject.ownerId)
      .selectAll()
      .executeTakeFirst()
    return introduction
  }
}
