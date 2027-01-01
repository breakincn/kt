import { AthleteRepo } from '../../../manage/domain/port/athlete.repo'
import { EventRepo } from '../../../manage/domain/port/event.repo'
import { MatchRepo } from '../../../manage/domain/port/match.repo'
import {
  ActivityNoFoundException,
  AthleteNoFoundException,
  EventNoFoundException,
  MatchNoFoundException,
  NoPermissionToAccessResourceException
} from '../../../shared/exception/exceptions'
import { ActivityRepo } from '../../domain/port/activity.repo'
import { ApplicationRepo } from '../../domain/port/application.repo'
import { ApplicationStateManageService } from '../../domain/service/application-state-manage.service'
import { SubmitApplicationService } from '../../domain/service/submit-application.service'
import { ApplicationsCheckedInEvent } from '../event/applications-checked-in.event'
import { Transactional } from '@nestjs-cls/transactional'
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'

@Injectable()
export class ApplicationService {
  constructor(
    private readonly submitApplicationService: SubmitApplicationService,
    private readonly applicationStateManageService: ApplicationStateManageService,
    @Inject(EventRepo) private readonly eventRepo: EventRepo,
    @Inject(MatchRepo) private readonly matchRepo: MatchRepo,
    @Inject(AthleteRepo) private readonly athleteRepo: AthleteRepo,
    @Inject(ApplicationRepo) private readonly applicationRepo: ApplicationRepo,
    @Inject(ActivityRepo) private readonly activityRepo: ActivityRepo,
    private eventEmitter: EventEmitter2
  ) {}

  @Transactional()
  public async submitApplication(
    userId: string,
    activityId: string,
    basic: { name: string; phone: string; representId: string },
    profiles: {
      name: string
      phone: string
      idCard: string | null
      emergency: string | null
      idCardPhoto: string[] | null
      insurance: string[] | null
      athleteId: string
    }[]
  ) {
    const activity = await this.activityRepo.getActivityById(activityId)
    if (!activity) throw new ActivityNoFoundException()
    const event = await this.eventRepo.getEventById(activity.eventId.value)
    if (!event) throw new EventNoFoundException()
    const match = await this.matchRepo.getMatchThroughEventId(event.id.value)
    if (!match) throw new MatchNoFoundException()
    const athlete = await this.athleteRepo.getAthleteByUserId(userId)
    if (!athlete) throw new AthleteNoFoundException()
    const application = await this.submitApplicationService.submitApplication(userId, event, activity, basic, profiles)
    await this.applicationRepo.save([application])
  }

  @Transactional()
  public async approveApplications(tenantId: string, applicationIds: string[]) {
    await this.assertOwnedByTenant(tenantId, applicationIds)
    const apps = await this.runStateChange(() => this.applicationStateManageService.approve(applicationIds))
    await this.applicationRepo.save(apps)
  }

  @Transactional()
  public async rejectApplications(tenantId: string, applicationIds: string[]) {
    await this.assertOwnedByTenant(tenantId, applicationIds)
    const apps = await this.runStateChange(() => this.applicationStateManageService.toReject(applicationIds))
    await this.applicationRepo.save(apps)
  }

  @Transactional()
  public async checkInApplications(tenantId: string, applicationIds: string[]) {
    await this.assertOwnedByTenant(tenantId, applicationIds)
    const apps = await this.runStateChange(() => this.applicationStateManageService.toCheckIn(applicationIds))
    if (apps.length === 0) throw new NotFoundException('没有可签到的报名申请')
    const activityId = apps[0].activityId.value
    const activity = await this.activityRepo.getActivityById(activityId)
    if (!activity) throw new ActivityNoFoundException()
    const event = await this.eventRepo.getEventById(activity.eventId.value)
    if (!event) throw new EventNoFoundException()
    await this.applicationRepo.save(apps)
    this.eventEmitter.emit(ApplicationsCheckedInEvent.NAME, new ApplicationsCheckedInEvent(apps, event.id.value))
  }

  /**
   * 审核 / 退回 / 签到原先只按 applicationId 操作，不校验报名活动是否属于当前租户，
   * 任何租户管理员都能改别人的报名状态。这里补上归属校验。
   */
  private async assertOwnedByTenant(tenantId: string, applicationIds: string[]) {
    for (const applicationId of applicationIds) {
      const application = await this.applicationRepo.getApplicationById(applicationId)
      if (!application) throw new NotFoundException('报名申请不存在')
      const activity = await this.activityRepo.getActivityByIdAndTenantId(application.activityId.value, tenantId)
      if (!activity) throw new NoPermissionToAccessResourceException()
    }
  }

  private async runStateChange<T>(change: () => Promise<T>): Promise<T> {
    try {
      return await change()
    } catch (error) {
      // 领域层用普通 Error 表达状态机违规，直接冒泡会变成 500
      throw new BadRequestException(ApplicationService.toReadableMessage(error))
    }
  }

  private static toReadableMessage(error: unknown): string {
    const message = error instanceof Error ? error.message : ''
    switch (message) {
      case 'Applications do not have same activity id':
        return '只能同时操作同一个报名活动下的申请'
      case 'One or some applications have been approved or rejected':
        return '存在状态不符的报名申请（例如已审核、已退回或未签到），请刷新后重试'
      default:
        return message || '操作失败'
    }
  }
}
