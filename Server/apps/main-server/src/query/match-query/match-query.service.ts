import { IntroductionTypeEnum } from '../../manage/types/introduction-type.enum'
import { MatchStatusEnum } from '../../manage/types/match-status.enum'
import { Photo } from '../../shared/ddd/value-objects/photo.vo'
import { Paginate } from '../../shared/paginate/paginate'
import { DateTimeHelper } from '../../shared/utils/date/date-time-helper'
import { IntroductionQueryRepo } from '../introduction-query/introduction-query.repo'
import { MatchQueryRepo } from './match-query.repo'
import { Inject, Injectable } from '@nestjs/common'

/**
 * 计算赛事对外展示的实时状态。
 * 数据库中的 status 只在显式开赛/完赛时改写（如生成场次、启动赛程），
 * 因此这里按比赛时间窗口兜底：开始前未开始、进行中 running、结束后 finished；
 * 已显式开赛/完赛的记录保持原状态，不会被时间回退。
 */
export function resolveMatchStatus(
  match: { status?: string | null; competitionStartFrom?: Date | string | null; competitionEndAt?: Date | string | null },
  now: Date = new Date()
): MatchStatusEnum {
  if (match.status === MatchStatusEnum.FINISHED) return MatchStatusEnum.FINISHED
  const start = match.competitionStartFrom ? new Date(match.competitionStartFrom).getTime() : NaN
  const end = match.competitionEndAt ? new Date(match.competitionEndAt).getTime() : NaN
  const current = now.getTime()
  if (Number.isFinite(end) && current > end) return MatchStatusEnum.FINISHED
  if (match.status === MatchStatusEnum.RUNNING) return MatchStatusEnum.RUNNING
  if (Number.isFinite(start) && current >= start) return MatchStatusEnum.RUNNING
  return MatchStatusEnum.NEW
}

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
    // 赛事未单独设置宣传图时，默认沿用所属赛季的宣传图
    const visualPath = match.visualPath || match.season?.visualPath
    return {
      id: match.id,
      name: match.name,
      status: resolveMatchStatus(match),
      location: match.location,
      visual: visualPath ? Photo.fullUrl(visualPath) : null,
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
