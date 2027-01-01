import { EventRepo } from '../../../manage/domain/port/event.repo'
import {
  ActivityAlreadyExistsException,
  ActivityNoFoundException,
  NoPermissionToAccessResourceException
} from '../../../shared/exception/exceptions'
import { GenderEnum } from '../../../shared/types/gender.enum'
import { ActivityFactory } from '../../domain/factory/activity.factory'
import { ActivityRepo } from '../../domain/port/activity.repo'
import { ChangeActivityService } from '../../domain/service/change-activity.service'
import { InputFieldEnum } from '../../types/input-field.enum'
import { PaymentTypeEnum } from '../../types/payment-type.enum'
import { UploadFieldEnum } from '../../types/upload-field.enum'
import { BadRequestException, Inject, Injectable } from '@nestjs/common'

@Injectable()
export class ActivityService {
  constructor(
    @Inject(ActivityRepo) private readonly activityRepo: ActivityRepo,
    @Inject(EventRepo) private readonly eventRepo: EventRepo,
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
    // 旧实现只按 eventId 查重，从不校验该赛事项目是否属于当前租户，
    // 任何租户管理员都能给别人的项目挂报名活动。这里补上归属校验。
    const event = await this.eventRepo.getEventByIdAndTenantId(props.eventId, tenantId)
    if (!event) throw new NoPermissionToAccessResourceException()
    let activity = await this.activityRepo.getActivityByEventId(props.eventId)
    if (activity) throw new ActivityAlreadyExistsException()
    try {
      activity = await this.activityFactory.create(tenantId, props)
    } catch (error) {
      // 领域层用普通 Error 表达规则违规，直接冒泡会变成 500
      throw new BadRequestException(ActivityService.toReadableMessage(error))
    }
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
    try {
      await this.changeActivityService.update(activity, props)
    } catch (error) {
      throw new BadRequestException(ActivityService.toReadableMessage(error))
    }

    await this.activityRepo.save(activity)
  }

  private static toReadableMessage(error: unknown): string {
    const message = error instanceof Error ? error.message : ''
    switch (message) {
      case '无法修改已开始或者已结束的报名活动':
        return '报名已开始或已结束，不能再修改报名配置'
      case '请输入收费金额':
        return '选择「自定义收费」时必须填写金额'
      case '起始生日不能大于结束生日':
        return '生日要求的起始日期不能晚于结束日期'
      case 'Sex 枚举值错误':
        return '性别要求只能是男（male）或女（female）'
      case 'ChargingType 枚举值错误':
        return '收费方式只能是免费（free）或自定义（custom）'
      default:
        return message || '报名配置不合法'
    }
  }
}
