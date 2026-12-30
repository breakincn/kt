import { ActivityAlreadyExistsException, ActivityNoFoundException } from '../../../shared/exception/exceptions'
import { GenderEnum } from '../../../shared/types/gender.enum'
import { ActivityFactory } from '../../domain/factory/activity.factory'
import { ActivityRepo } from '../../domain/port/activity.repo'
import { ChangeActivityService } from '../../domain/service/change-activity.service'
import { InputFieldEnum } from '../../types/input-field.enum'
import { PaymentTypeEnum } from '../../types/payment-type.enum'
import { UploadFieldEnum } from '../../types/upload-field.enum'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class ActivityService {
  constructor(
    @Inject(ActivityRepo) private readonly activityRepo: ActivityRepo,
    private readonly activityFactory: ActivityFactory,
    private readonly changeActivityService: ChangeActivityService
  ) {}

  public async create(
    tenantId: string,
    props: {
      eventId: string
      maxNumOfApps: number
      requirement: {
        birthdayRequirement: {
          startFrom: Date | null
          endAt: Date | null
        } | null
        genderRequirement: GenderEnum | null
        teamMemberAmountRequirement: {
          min: number
          max: number
        } | null
      }
      registrationDateSpan: { startFrom: Date; endAt: Date }
      checkInDateSpan: { startFrom: Date; endAt: Date } | null
      inputFields: InputFieldEnum[]
      uploadFields: UploadFieldEnum[]
      payment: {
        paymentType: PaymentTypeEnum
        fee: number | null
      }
      remark: string | null
    }
  ) {
    let activity = await this.activityRepo.getActivityByEventId(props.eventId)
    if (activity) throw new ActivityAlreadyExistsException()
    activity = await this.activityFactory.create(tenantId, props)
    await this.activityRepo.save(activity)
  }

  public async update(
    tenantId: string,
    activityId: string,
    props: {
      maxNumOfApps: number
      requirement: {
        birthdayRequirement: {
          startFrom: Date | null
          endAt: Date | null
        } | null
        genderRequirement: GenderEnum | null
        teamMemberAmountRequirement: {
          min: number
          max: number
        } | null
      }
      registrationDateSpan: { startFrom: Date; endAt: Date }
      checkInDateSpan: { startFrom: Date; endAt: Date } | null
      inputFields: InputFieldEnum[]
      uploadFields: UploadFieldEnum[]
      payment: {
        paymentType: PaymentTypeEnum
        fee: number | null
      }
      remark: string | null
    }
  ) {
    const activity = await this.activityRepo.getActivityByIdAndTenantId(activityId, tenantId)
    if (!activity) throw new ActivityNoFoundException()
    await this.changeActivityService.update(activity, props)

    await this.activityRepo.save(activity)
  }
}
