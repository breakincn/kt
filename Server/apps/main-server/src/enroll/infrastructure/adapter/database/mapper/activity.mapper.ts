import { activities } from '../../../../../shared/schemas'
import { DateHelper } from '../../../../../shared/utils/date/date-helper'
import { ActivityFactory } from '../../../../domain/factory/activity.factory'
import { Activity } from '../../../../domain/model/activity.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof activities>>
type Insert = Insertable<Kyselify<typeof activities>>

export class ActivityMapper {
  static toEntity(po: Select): Activity {
    return ActivityFactory.create({
      id: po.id,
      maxNumOfApps: po.maxNumOfApps,
      requirement: {
        birthdayRequirement: po.requirement.birthdayRequirement
          ? {
              startFrom: po.requirement.birthdayRequirement.startFrom
                ? new Date(po.requirement.birthdayRequirement.startFrom)
                : null,
              endAt: po.requirement.birthdayRequirement.endAt
                ? new Date(po.requirement.birthdayRequirement.endAt)
                : null
            }
          : null,
        genderRequirement: po.requirement.genderRequirement,
        teamMemberAmountRequirement: po.requirement.teamMemberAmountRequirement
          ? {
              min: po.requirement.teamMemberAmountRequirement.min,
              max: po.requirement.teamMemberAmountRequirement.max
            }
          : null
      },
      inputFields: po.inputFields,
      uploadFields: po.uploadFields,
      payment: po.payment,
      remark: po.remark,
      eventId: po.eventId,
      registrationDateSpan: {
        startFrom: po.registrationStartFrom,
        endAt: po.registrationEndAt
      },
      checkInDateSpan:
        po.checkInStartFrom && po.checkInEndAt
          ? {
              startFrom: po.checkInStartFrom,
              endAt: po.checkInEndAt
            }
          : null,
      tenantId: po.tenantId
    })
  }

  static toPO(specification: Activity): Insert {
    return {
      id: specification.id.value,
      maxNumOfApps: specification.maxNumOfApps,
      requirement: {
        birthdayRequirement: specification.requirement.birthdayRequirement
          ? {
              startFrom: specification.requirement.birthdayRequirement.startFrom
                ? new DateHelper(specification.requirement.birthdayRequirement.startFrom.date).formatToLocalDateString()
                : null,
              endAt: specification.requirement.birthdayRequirement.endAt
                ? new DateHelper(specification.requirement.birthdayRequirement.endAt.date).formatToLocalDateString()
                : null
            }
          : null,
        genderRequirement: specification.requirement.genderRequirement
          ? specification.requirement.genderRequirement.name
          : null,
        teamMemberAmountRequirement: specification.requirement.teamMemberAmountRequirement
          ? {
              min: specification.requirement.teamMemberAmountRequirement.min,
              max: specification.requirement.teamMemberAmountRequirement.max
            }
          : null
      },
      inputFields: specification.inputFields.map((field) => field.fieldName),
      uploadFields: specification.uploadFields.map((field) => field.fieldName),
      payment: {
        fee: specification.payment.fee,
        paymentType: specification.payment.paymentType
      },
      remark: specification.remark ? specification.remark.content : null,
      eventId: specification.eventId.value,
      registrationStartFrom: specification.registrationDateSpan.startFrom,
      registrationEndAt: specification.registrationDateSpan.endAt,
      checkInStartFrom: specification.checkInDateSpan?.startFrom ?? null,
      checkInEndAt: specification.checkInDateSpan?.endAt ?? null,
      tenantId: specification.tenantId.value
    }
  }
}
