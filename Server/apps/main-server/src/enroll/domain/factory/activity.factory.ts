import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import { DateSpan } from '../../../shared/ddd/value-objects/date-span.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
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

class ActivityBuilder extends Factory<Activity> {
  constructor(entity: Activity, businessValidators: BusinessValidator[] = []) {
    super(entity, businessValidators)
  }
}

@Injectable()
export class ActivityFactory {
  static create(props: {
    id: string | null
    maxNumOfApps: number
    registrationDateSpan: { startFrom: Date; endAt: Date }
    checkInDateSpan: { startFrom: Date; endAt: Date } | null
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
    inputFields: InputFieldEnum[]
    uploadFields: UploadFieldEnum[]
    payment: {
      paymentType: PaymentTypeEnum
      fee: number | null
    }
    remark: string | null
    eventId: string
    tenantId: string
  }) {
    const specification = new Activity({
      id: props.id ? new ID(props.id) : ID.generate(),
      maxNumOfApps: props.maxNumOfApps,
      requirement: new Requirement(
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
      ),
      inputFields: props.inputFields.map((inputField) => new InputField(inputField)),
      uploadFields: props.uploadFields.map((uploadField) => new UploadField(uploadField)),
      payment: new Payment(props.payment.paymentType, props.payment.fee),
      remark: props.remark ? new Text(props.remark) : null,
      eventId: new ID(props.eventId),
      tenantId: new ID(props.tenantId),
      registrationDateSpan: new DateSpan(props.registrationDateSpan.startFrom, props.registrationDateSpan.endAt),
      checkInDateSpan: props.checkInDateSpan
        ? new DateSpan(props.checkInDateSpan.startFrom, props.checkInDateSpan.endAt)
        : null
    })
    return specification
  }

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
      inputFields: InputFieldEnum[]
      uploadFields: UploadFieldEnum[]
      payment: {
        paymentType: PaymentTypeEnum
        fee: number | null
      }
      registrationDateSpan: { startFrom: Date; endAt: Date }
      checkInDateSpan: { startFrom: Date; endAt: Date } | null
      remark: string | null
    }
  ) {
    const specification = ActivityFactory.create({
      id: null,
      ...props,
      tenantId
    })
    return new ActivityBuilder(specification).build()
  }
}
