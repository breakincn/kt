import { IntroductionTypeEnum } from '../../manage/types/introduction-type.enum'
import { Photo } from '../../shared/ddd/value-objects/photo.vo'
import { Paginate } from '../../shared/paginate/paginate'
import { DateTimeHelper } from '../../shared/utils/date/date-time-helper'
import { IntroductionQueryRepo } from '../introduction-query/introduction-query.repo'
import { MatchQueryRepo } from './match-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class MatchQueryService {
  constructor(
    @Inject(MatchQueryRepo) private readonly matchQueryRepo: MatchQueryRepo,
    @Inject(IntroductionQueryRepo) private readonly introductionQueryRepo: IntroductionQueryRepo
  ) {}

  async getMatchIntroduction(matchId: string) {
    const queryObject = {
      type: IntroductionTypeEnum.MATCH,
      ownerId: matchId
    }
    const introduction = await this.introductionQueryRepo.getIntroduction(queryObject)
    return {
      content: introduction?.content ?? null
    }
  }

  async getMatches(
    queryObject: {
      tenantId?: string
      seasonId?: string
      nameLike?: string
      startFrom?: Date
      endAt?: Date
    },
    paginateObject: Paginate
  ) {
    const result = await this.matchQueryRepo.getMatches(queryObject, paginateObject)
    return {
      data: result.data.map((match) => this.matchPO2DTO(match)),
      pagination: result.pagination
    }
  }

  async getMatchById(matchId: string) {
    const match = await this.matchQueryRepo.getMatchById(matchId)
    if (!match) {
      return null
    }
    return this.matchPO2DTO(match)
  }

  private matchPO2DTO(match: any) {
    return {
      id: match.id,
      name: match.name,
      status: match.status,
      location: match.location,
      visual: match.visualPath ? Photo.fullUrl(match.visualPath) : null,
      competitionStartFrom: new DateTimeHelper(match.competitionStartFrom).formatToLocalDateTimeString(),
      competitionEndAt: new DateTimeHelper(match.competitionEndAt).formatToLocalDateTimeString(),
      createdAt: new DateTimeHelper(match.createdAt).formatToLocalDateTimeString(),
      season: match.season
        ? {
            id: match.season.id,
            name: match.season.name,
            logo: match.season.logoPath ? Photo.fullUrl(match.season.logoPath) : null,
            visual: match.season.visualPath ? Photo.fullUrl(match.season.visualPath) : null,
            createdAt: new DateTimeHelper(match.season.createdAt).formatToLocalDateTimeString()
          }
        : null
    }
  }
}
