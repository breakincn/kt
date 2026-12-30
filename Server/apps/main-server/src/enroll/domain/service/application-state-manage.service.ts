import { BibNo } from '../../../manage/domain/model/bib-number.vo'
import { EventRepo } from '../../../manage/domain/port/event.repo'
import { BibNoGenService } from '../../../manage/domain/service/bib-no-gen.service'
import { ActivityNoFoundException, EventNoFoundException } from '../../../shared/exception/exceptions'
import { Activity } from '../model/activity.entity'
import { Application } from '../model/application.entity'
import { ActivityRepo } from '../port/activity.repo'
import { ApplicationRepo } from '../port/application.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class ApplicationStateManageService {
  constructor(
    @Inject(ApplicationRepo) private readonly applicationRepo: ApplicationRepo,
    @Inject(ActivityRepo) private readonly activityRepo: ActivityRepo,
    @Inject(EventRepo) private readonly eventRepo: EventRepo,
    private readonly bibNoGenService: BibNoGenService
  ) {}

  public async approve(applicationIds: string[]) {
    const apps = await this.applicationRepo.getLockedApplicationsByIds(applicationIds)
    if (!this.isAppsHasSameActyId(apps)) {
      throw new Error('Applications do not have same activity id')
    }
    if (!apps.every((app) => app.isPending()))
      throw new Error('One or some applications have been approved or rejected')
    const activityId = apps[0].activityId.value
    const activity = await this.activityRepo.getActivityById(activityId)
    if (!activity) throw new ActivityNoFoundException()
    const allLockedApps = await this.applicationRepo.getLockedApplicationsByActivityId(activity.id.value)
    const pendedApps = apps.filter((app) => app.isPending())
    await this.genBibNoForApps(activity, allLockedApps, pendedApps)
    if (activity.isNeedCheckIn) {
      return await this.toNoShow(pendedApps)
    } else {
      return await this.toApproval(pendedApps)
    }
  }

  public async toReject(applicationIds: string[]) {
    const apps = await this.applicationRepo.getLockedApplicationsByIds(applicationIds)
    if (!this.isAppsHasSameActyId(apps)) {
      throw new Error('Applications do not have same activity id')
    }
    if (!apps.every((app) => app.isPending()))
      throw new Error('One or some applications have been approved or rejected')
    const pendingApps = apps.filter((app) => app.isPending())
    pendingApps.forEach((app) => app.toReject())
    return pendingApps
  }

  public async toCheckIn(applicationIds: string[]) {
    const apps = await this.applicationRepo.getLockedApplicationsByIds(applicationIds)
    if (!this.isAppsHasSameActyId(apps)) {
      throw new Error('Applications do not have same activity id')
    }
    if (!apps.every((app) => app.isNoShow())) throw new Error('One or some applications have been approved or rejected')
    const noShowApps = apps.filter((app) => app.isNoShow())
    noShowApps.forEach((app) => app.toCheckIn())
    return noShowApps
  }

  private async toNoShow(apps: Application[]) {
    apps.forEach((app) => app.toNoShow())
    return apps
  }

  private async toApproval(apps: Application[]) {
    apps.forEach((app) => app.toApprove())
    return apps
  }

  public async genBibNoForApps(activity: Activity, all: Application[], apps: Application[]) {
    const allUsedNumbers = all
      .map((application) => application.bibNo)
      .filter((bibNo): bibNo is BibNo => bibNo !== null)
      .map((bibNo) => bibNo.number)
    const event = await this.eventRepo.getEventById(activity.eventId.value)
    if (!event) throw new EventNoFoundException()
    const bibNoRule = event.bibNoSpec
    const newBibNos = this.bibNoGenService.gen(bibNoRule, allUsedNumbers, apps.length)
    apps.forEach((app) => {
      app.changeBibNoTo(newBibNos.shift()!)
    })
    return apps
  }

  private isAppsHasSameActyId(apps: Application[]): boolean {
    return apps.every((app) => app.activityId.value === apps[0].activityId.value)
  }
}
