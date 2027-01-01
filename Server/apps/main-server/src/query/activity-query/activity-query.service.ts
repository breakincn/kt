import { DateTimeHelper } from '../../shared/utils/date/date-time-helper'
import { ActivityQueryRepo } from './activity-query.repo'
import { Inject, Injectable, NotFoundException } from '@nestjs/common'

@Injectable()
export class ActivityQueryService {
  constructor(@Inject(ActivityQueryRepo) private readonly activityQueryRepo: ActivityQueryRepo) {}

  public async getActivityById(activityId: string) {
    const result = (await this.activityQueryRepo.getActivityById(activityId)) as any
    // 查不到时原先直接给 undefined 赋字段，会抛 TypeError 变成 500
    if (!result) throw new NotFoundException('报名活动不存在')
    result.registrationDateSpan = {
      startFrom: new DateTimeHelper(result.registrationStartFrom).formatToLocalDateTimeString(),
      endAt: new DateTimeHelper(result.registrationEndAt).formatToLocalDateTimeString()
    }

    result.checkInDateSpan =
      result.checkInEndAt === null || result.checkInStartFrom === null
        ? null
        : {
            startFrom: result.checkInStartFrom
              ? new DateTimeHelper(result.checkInStartFrom).formatToLocalDateTimeString()
              : null,
            endAt: result.checkInEndAt ? new DateTimeHelper(result.checkInEndAt).formatToLocalDateTimeString() : null
          }
    delete result.registrationStartFrom
    delete result.registrationEndAt
    delete result.checkInStartFrom
    delete result.checkInEndAt
    return result
  }

  public async getActivitiesThroughMatchId(matchId: string) {
    const result = await this.activityQueryRepo.getActivitiesThroughMatchId(matchId)
    result.forEach((r) => {
      const anyResult = r as any
      anyResult.registrationDateSpan = {
        startFrom: new DateTimeHelper(r.registrationStartFrom).formatToLocalDateTimeString(),
        endAt: new DateTimeHelper(r.registrationEndAt).formatToLocalDateTimeString()
      }

      anyResult.checkInDateSpan =
        r.checkInEndAt === null || r.checkInStartFrom === null
          ? null
          : {
              startFrom: r.checkInStartFrom
                ? new DateTimeHelper(r.checkInStartFrom).formatToLocalDateTimeString()
                : null,
              endAt: r.checkInEndAt ? new DateTimeHelper(r.checkInEndAt).formatToLocalDateTimeString() : null
            }
      delete anyResult.registrationStartFrom
      delete anyResult.registrationEndAt
      delete anyResult.checkInStartFrom
      delete anyResult.checkInEndAt
    })

    return result
  }
}
