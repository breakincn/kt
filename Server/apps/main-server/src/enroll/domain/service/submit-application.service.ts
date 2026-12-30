import { EventType } from '../../../manage/domain/model/enum-type-vo/event-type.vo'
import { Event } from '../../../manage/domain/model/event.entity'
import { EventTypeEnum } from '../../../manage/types/event-type.enum'
import { ApplicationStateEnum } from '../../types/application-state.enum'
import { ApplicationTypeEnum } from '../../types/application-type.enum'
import { ApplicationFactory } from '../factory/application.factory'
import { Activity } from '../model/activity.entity'
import { Profile } from '../model/profile.vo'
import { ApplicationRepo } from '../port/application.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class SubmitApplicationService {
  constructor(
    @Inject(ApplicationRepo) private readonly applicationRepo: ApplicationRepo,
    private readonly applicationFactory: ApplicationFactory
  ) {}

  public async submitApplication(
    userId: string,
    event: Event,
    activity: Activity,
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
    await this.checkRegistrationDate(activity)
    await this.checkMaxApplications(activity)
    await this.checkProfilesWithEvent(profiles, event)
    await this.checkEventIsNew(event)
    let application = await this.checkApplicationDupThenFetch(userId, activity.id.value)
    if (application) {
      application.changeProfilesTo(profiles.map((profile) => new Profile(profile)))
      application.toPending()
    } else {
      application = await this.applicationFactory.createApplication(
        userId,
        activity.id.value,
        { type: this.mapEventTypeToApplicationType(event.type), ...basic },
        profiles
      )
    }
    return application
  }

  private async checkEventIsNew(event: Event) {
    if (!event.isNew()) {
      throw new Error('Event is not new')
    }
  }

  private async checkProfilesWithEvent(profiles: any[], event: Event) {
    if (event.isPersonal()) {
      if (profiles.length !== 1) {
        throw new Error('Invalid number of profiles')
      }
    }
    if (profiles.length === 0) {
      throw new Error('Invalid number of profiles')
    }
  }

  private mapEventTypeToApplicationType(eventType: EventType) {
    switch (eventType.name) {
      case EventTypeEnum.SINGLE:
        return ApplicationTypeEnum.PERSONAL
      case EventTypeEnum.CREW:
        return ApplicationTypeEnum.GROUP
      default:
        throw new Error('Invalid event type')
    }
  }

  private async checkApplicationDupThenFetch(userId: string, activityId: string) {
    const applicationDup = await this.applicationRepo.getApplicationByUserIdAndActivityId(userId, activityId)
    if (applicationDup) {
      if (applicationDup.state!.name !== ApplicationStateEnum.REJECTED) {
        throw new Error('You have already submitted an application')
      }
    }
    return applicationDup
  }

  private async checkRegistrationDate(activity: Activity) {
    if (!activity.isRegOpen()) {
      throw new Error('Registration is not open or closed')
    }
  }

  private async checkMaxApplications(activity: Activity) {
    const activityId = activity.id.value
    const numOfApplications = await this.applicationRepo.countApplicationsByActivityId(activityId)
    if (numOfApplications >= activity.maxNumOfApps) {
      throw new Error('Reach max applications')
    }
  }
}
