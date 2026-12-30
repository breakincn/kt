import { Photo } from '../../shared/ddd/value-objects/photo.vo'
import { DateTimeHelper } from '../../shared/utils/date/date-time-helper'
import { ActivityQueryRepo } from '../activity-query/activity-query.repo'
import { EventQueryRepo } from '../event-query/event-query.repo'
import { ApplicationQueryRepo } from './application-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class ApplicationQueryService {
  constructor(
    @Inject(ApplicationQueryRepo) private readonly applicationQueryRepo: ApplicationQueryRepo,
    @Inject(ActivityQueryRepo) private readonly activityQueryRepo: ActivityQueryRepo,
    @Inject(EventQueryRepo) private readonly eventQueryRepo: EventQueryRepo
  ) {}

  async getApplicationsSubmitByUser(userId: string) {
    const applications = await this.applicationQueryRepo.getApplicationsSubmitByUser(userId)
    applications.forEach((app: any) => {
      app.activity.event.match.visual = app.activity.event.match.visualPath
        ? Photo.fullUrl(app.activity.event.match.visualPath)
        : null
      delete app.activity.event.match.visualPath
      app.activity.event.match.competitionStartFrom = new DateTimeHelper(
        app.activity.event.match.competitionStartFrom
      ).formatToLocalDateTimeString()
      app.activity.event.match.competitionEndTo = new DateTimeHelper(
        app.activity.event.match.competitionEndTo
      ).formatToLocalDateTimeString()
      app.createdAt = new DateTimeHelper(app.createdAt).formatToLocalDateTimeString()
      app.updatedAt = new DateTimeHelper(app.updatedAt).formatToLocalDateTimeString()
    })
    return applications
  }

  async getApplicationsHasUser(userId: string) {
    const applications = await this.applicationQueryRepo.getApplicationsHasUser(userId)
    applications.forEach((app: any) => {
      app.activity.event.match.visual = app.activity.event.match.visualPath
        ? Photo.fullUrl(app.activity.event.match.visualPath)
        : null
      delete app.activity.event.match.visualPath
      app.activity.event.match.competitionStartFrom = new DateTimeHelper(
        app.activity.event.match.competitionStartFrom
      ).formatToLocalDateTimeString()
      app.activity.event.match.competitionEndTo = new DateTimeHelper(
        app.activity.event.match.competitionEndTo
      ).formatToLocalDateTimeString()
      app.createdAt = new DateTimeHelper(app.createdAt).formatToLocalDateTimeString()
      app.updatedAt = new DateTimeHelper(app.updatedAt).formatToLocalDateTimeString()
    })
    return applications
  }

  async getApplicationsByActivityId(activityId: string, tenantId: string) {
    const activity = await this.activityQueryRepo.getActivityById(activityId)
    if (!activity || activity.tenantId !== tenantId) throw new Error('activity not found')
    const event = await this.eventQueryRepo.getEvent(activity.eventId)
    if (!event) throw new Error('event not found')
    const applications = await this.applicationQueryRepo.getApplicationsByActivityId(activityId)
    applications.forEach((app: any) => {
      app.createdAt = new DateTimeHelper(app.createdAt).formatToLocalDateTimeString()
      app.updatedAt = new DateTimeHelper(app.updatedAt).formatToLocalDateTimeString()
      app.profile.forEach((profile: any) => {
        profile.idCardPhoto = (profile.idCardPhoto ?? []).map((photo: any) => Photo.fullUrl(photo))
        profile.insurance = (profile.insurance ?? []).map((photo: any) => Photo.fullUrl(photo))
      })
    })
    return applications
  }

  async getApplicationById(applicationId: string) {
    const application = await this.applicationQueryRepo.getApplicationById(applicationId)
    if (!application) throw new Error('application not found')
    application.createdAt = new DateTimeHelper(application.createdAt).formatToLocalDateTimeString()
    application.updatedAt = new DateTimeHelper(application.updatedAt).formatToLocalDateTimeString()
    application.profiles.forEach((profile: any) => {
      profile.idCardPhoto = (profile.idCardPhoto ?? []).map((photo: any) => Photo.fullUrl(photo))
      profile.insurance = (profile.insurance ?? []).map((photo: any) => Photo.fullUrl(photo))
    })
    application.profile = application.profiles
    delete application.profiles
    return application
  }
}
