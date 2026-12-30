import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Introduction } from '../../../../domain/model/introduction.entity'
import { IntroductionRepo } from '../../../../domain/port/introduction.repo'
import { IntroductionTypeEnum } from '../../../../types/introduction-type.enum'
import { IntroductionMapper } from '../mapper/introduction.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class IntroductionRepoImpl implements IntroductionRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async save(introduction: Introduction): Promise<void> {
    const introductionPO = IntroductionMapper.toPO(introduction)
    await this.txHost.tx
      .insertInto('introductions')
      .values(introductionPO)
      .onDuplicateKeyUpdate(introductionPO)
      // .onConflict((oc) => oc.columns(['ownerId', 'type']).doUpdateSet(introductionPO))
      .execute()
  }

  async getMatchIntroductionByOwnerId(ownerId: string): Promise<Introduction | undefined> {
    const introductionPO = await this.txHost.tx
      .selectFrom('introductions')
      .where('ownerId', '=', ownerId)
      .where('type', '=', IntroductionTypeEnum.MATCH)
      .selectAll()
      .executeTakeFirst()
    if (introductionPO) {
      return IntroductionMapper.toEntity(introductionPO)
    }
  }

  async getSeasonIntroductionByOwnerId(ownerId: string): Promise<Introduction | undefined> {
    const introductionPO = await this.txHost.tx
      .selectFrom('introductions')
      .where('ownerId', '=', ownerId)
      .where('type', '=', IntroductionTypeEnum.SEASON)
      .selectAll()
      .executeTakeFirst()
    if (introductionPO) {
      return IntroductionMapper.toEntity(introductionPO)
    }
  }

  async getOfficialIntroductionByOwnerId(ownerId: string): Promise<Introduction | undefined> {
    const introductionPO = await this.txHost.tx
      .selectFrom('introductions')
      .where('ownerId', '=', ownerId)
      .where('type', '=', IntroductionTypeEnum.OFFICIAL)
      .selectAll()
      .executeTakeFirst()
    if (introductionPO) {
      return IntroductionMapper.toEntity(introductionPO)
    }
  }
}
