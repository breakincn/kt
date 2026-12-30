import { IntroductionTypeEnum } from '../../manage/types/introduction-type.enum'
import { Photo } from '../../shared/ddd/value-objects/photo.vo'
import { IntroductionQueryRepo } from '../introduction-query/introduction-query.repo'
import { OfficialQueryRepo } from './official-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class OfficialQueryService {
  constructor(
    @Inject(OfficialQueryRepo) private readonly officialQueryRepo: OfficialQueryRepo,
    @Inject(IntroductionQueryRepo) private readonly introductionQueryRepo: IntroductionQueryRepo
  ) {}

  async getOfficialsOfMatch(matchId: string) {
    const result = await this.officialQueryRepo.getOfficialsOfMatch(matchId)
    return result.map((official) => {
      return {
        id: official.id,
        name: official.name,
        type: official.functionType,
        country: official.country,
        title: official.title,
        avatar: official.avatarPath ? Photo.fullUrl(official.avatarPath) : null
      }
    })
  }

  async getOfficialIntroduction(officialId: string) {
    const queryObject = {
      type: IntroductionTypeEnum.OFFICIAL,
      ownerId: officialId
    }
    const introduction = await this.introductionQueryRepo.getIntroduction(queryObject)
    return {
      content: introduction?.content ?? null
    }
  }
}
