import { AthleteRepo } from '../../../manage/domain/port/athlete.repo'
import { EventRepo } from '../../../manage/domain/port/event.repo'
import { MatchRepo } from '../../../manage/domain/port/match.repo'
import {
  ActivityNoFoundException,
  AthleteNoFoundException,
  EventNoFoundException,
  MatchNoFoundException
} from '../../../shared/exception/exceptions'
import { ActivityRepo } from '../../domain/port/activity.repo'
import { ApplicationRepo } from '../../domain/port/application.repo'
import { ApplicationStateManageService } from '../../domain/service/application-state-manage.service'
import { SubmitApplicationService } from '../../domain/service/submit-application.service'
import { ApplicationsCheckedInEvent } from '../event/applications-checked-in.event'
import { Transactional } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'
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
  public async approveApplications(applicationIds: string[]) {
    const apps = await this.applicationStateManageService.approve(applicationIds)
    await this.applicationRepo.save(apps)
  }

  @Transactional()
  public async rejectApplications(applicationIds: string[]) {
    const apps = await this.applicationStateManageService.toReject(applicationIds)
    await this.applicationRepo.save(apps)
  }

  @Transactional()
  public async checkInApplications(applicationIds: string[]) {
    const apps = await this.applicationStateManageService.toCheckIn(applicationIds)
    const activityId = apps[0].activityId.value
    const activity = await this.activityRepo.getActivityById(activityId)
    if (!activity) throw new ActivityNoFoundException()
    const event = await this.eventRepo.getEventById(activity.eventId.value)
    if (!event) throw new EventNoFoundException()
    await this.applicationRepo.save(apps)
    this.eventEmitter.emit(ApplicationsCheckedInEvent.NAME, new ApplicationsCheckedInEvent(apps, event.id.value))
  }
}
