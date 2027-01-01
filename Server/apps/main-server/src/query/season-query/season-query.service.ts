import { IntroductionTypeEnum } from '../../manage/types/introduction-type.enum'
import { Photo } from '../../shared/ddd/value-objects/photo.vo'
import { Paginate } from '../../shared/paginate/paginate'
import { DateTimeHelper } from '../../shared/utils/date/date-time-helper'
import { IntroductionQueryRepo } from '../introduction-query/introduction-query.repo'
import { SeasonQueryRepo } from './season-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class SeasonQueryService {
  constructor(
    @Inject(SeasonQueryRepo) private readonly seasonQueryRepo: SeasonQueryRepo,
    @Inject(IntroductionQueryRepo) private readonly introductionQueryRepo: IntroductionQueryRepo
  ) {}

  async getSeasons(
    queryObject: { nameLike?: string; tenantId?: string },
    paginateObject: Paginate
  ) {
    const result = await this.seasonQueryRepo.getSeasons(queryObject, paginateObject)
    return {
      data: result.data.map((season) => ({
        id: season.id,
        name: season.name,
        logo: season.logoPath ? Photo.fullUrl(season.logoPath) : null,
        visual: season.visualPath ? Photo.fullUrl(season.visualPath) : null,
        startFrom: season.startFrom ? new DateTimeHelper(season.startFrom).formatToLocalDateTimeString() : null,
        endAt: season.endAt ? new DateTimeHelper(season.endAt).formatToLocalDateTimeString() : null,
        createdAt: new DateTimeHelper(season.createdAt).formatToLocalDateTimeString()
      })),
      pagination: result.pagination
    }
  }

  async getSeasonById(seasonId: string) {
    const season = await this.seasonQueryRepo.getSeasonById(seasonId)
    if (!season) {
      return null
    }
    return {
      id: season.id,
      name: season.name,
      logo: season.logoPath ? Photo.fullUrl(season.logoPath) : null,
      visual: season.visualPath ? Photo.fullUrl(season.visualPath) : null,
      startFrom: season.startFrom ? new DateTimeHelper(season.startFrom).formatToLocalDateTimeString() : null,
      endAt: season.endAt ? new DateTimeHelper(season.endAt).formatToLocalDateTimeString() : null,
      createdAt: new DateTimeHelper(season.createdAt).formatToLocalDateTimeString()
    }
  }

  async getSeasonIntroduction(seasonId: string) {
    const queryObject = {
      type: IntroductionTypeEnum.SEASON,
      ownerId: seasonId
    }
    const introduction = await this.introductionQueryRepo.getIntroduction(queryObject)
    return {
      content: introduction?.content ?? null
    }
  }
}
