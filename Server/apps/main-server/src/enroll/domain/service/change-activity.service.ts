import { DateSpan } from '../../../shared/ddd/value-objects/date-span.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { GenderEnum } from '../../../shared/types/gender.enum'
import { InputFieldEnum } from '../../types/input-field.enum'
import { PaymentTypeEnum } from '../../types/payment-type.enum'
import { UploadFieldEnum } from '../../types/upload-field.enum'
import { Activity } from '../model/activity.entity'
import { InputField } from '../model/enum-type-vo/input-field.vo'
import { UploadField } from '../model/enum-type-vo/upload-field.vo'
import { Payment } from '../model/payment.vo'
import {
  BirthdayRequirement,
  GenderRequirement,
  Requirement,
  TeamMemberAmountRequirement
} from '../model/requirement.vo'
import { Injectable } from '@nestjs/common'

@Injectable()
export class ChangeActivityService {
  constructor() {}

  public async update(
    activity: Activity,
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
    if (activity.isRegOpen() || activity.isRegClosed()) {
      throw new Error('无法修改已开始或者已结束的报名活动')
    }
    activity.changeMaxNumOfAppsTo(props.maxNumOfApps)
    activity.changeRequirementTo(
      new Requirement(
        props.requirement.birthdayRequirement
          ? new BirthdayRequirement(
              props.requirement.birthdayRequirement.startFrom,
              props.requirement.birthdayRequirement.endAt
            )
          : null,
        props.requirement.genderRequirement ? new GenderRequirement(props.requirement.genderRequirement) : null,
        props.requirement.teamMemberAmountRequirement
          ? new TeamMemberAmountRequirement(
              props.requirement.teamMemberAmountRequirement.min,
              props.requirement.teamMemberAmountRequirement.max
            )
          : null
      )
    )
    activity.changeInputFieldsTo(props.inputFields.map((field) => new InputField(field)))
    activity.changeUploadFieldsTo(props.uploadFields.map((field) => new UploadField(field)))
    activity.changePaymentTo(new Payment(props.payment.paymentType, props.payment.fee))
    activity.changeRemarkTo(props.remark ? new Text(props.remark) : null)
    activity.changeRegistrationDateSpanTo(
      new DateSpan(props.registrationDateSpan.startFrom, props.registrationDateSpan.endAt)
    )
    activity.changeCheckInDateSpanTo(
      props.checkInDateSpan ? new DateSpan(props.checkInDateSpan.startFrom, props.checkInDateSpan.endAt) : null
    )

    return activity
  }
}
