import { DateSpan } from '../../../shared/ddd/value-objects/date-span.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { InputField } from './enum-type-vo/input-field.vo'
import { UploadField } from './enum-type-vo/upload-field.vo'
import { Payment } from './payment.vo'
import { Requirement } from './requirement.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Activity extends AggregateRoot {
  private _id: ID
  private _maxNumOfApps: number
  private _requirement: Requirement
  private _inputFields: InputField[]
  private _uploadFields: UploadField[]
  private _payment: Payment
  private _registrationDateSpan: DateSpan
  private _checkInDateSpan: DateSpan | null

  private _eventId: ID
  private _remark: Text | null
  private _tenantId: ID

  constructor(props: {
    id: ID
    maxNumOfApps: number
    requirement: Requirement
    inputFields: InputField[]
    uploadFields: UploadField[]
    payment: Payment
    remark: Text | null
    eventId: ID
    registrationDateSpan: DateSpan
    checkInDateSpan: DateSpan | null
    tenantId: ID
  }) {
    super()
    this._id = props.id
    this._maxNumOfApps = props.maxNumOfApps
    this._requirement = props.requirement
    this._inputFields = props.inputFields
    this._uploadFields = props.uploadFields
    this._payment = props.payment
    this._remark = props.remark
    this._eventId = props.eventId
    this._registrationDateSpan = props.registrationDateSpan
    this._checkInDateSpan = props.checkInDateSpan
    this._tenantId = props.tenantId
  }

  get id(): ID {
    return this._id
  }

  get maxNumOfApps(): number {
    return this._maxNumOfApps
  }

  changeMaxNumOfAppsTo(maxNumOfApps: number) {
    this._maxNumOfApps = maxNumOfApps
  }

  get requirement(): Requirement {
    return this._requirement
  }

  changeRequirementTo(requirement: Requirement) {
    this._requirement = requirement
  }

  get inputFields(): InputField[] {
    return this._inputFields
  }

  changeInputFieldsTo(inputFields: InputField[]) {
    this._inputFields = inputFields
  }

  get uploadFields(): UploadField[] {
    return this._uploadFields
  }

  changeUploadFieldsTo(uploadFields: UploadField[]) {
    this._uploadFields = uploadFields
  }

  get payment(): Payment {
    return this._payment
  }

  changePaymentTo(payment: Payment) {
    this._payment = payment
  }

  get remark(): Text | null {
    return this._remark
  }

  changeRemarkTo(remark: Text | null) {
    this._remark = remark
  }

  get eventId(): ID {
    return this._eventId
  }

  get registrationDateSpan(): DateSpan {
    return this._registrationDateSpan
  }

  changeRegistrationDateSpanTo(registrationDateSpan: DateSpan) {
    this._registrationDateSpan = registrationDateSpan
  }

  get checkInDateSpan(): DateSpan | null {
    return this._checkInDateSpan
  }

  changeCheckInDateSpanTo(checkInDateSpan: DateSpan | null) {
    this._checkInDateSpan = checkInDateSpan
  }

  get tenantId(): ID {
    return this._tenantId
  }

  isRegOpen() {
    const now = new Date()
    return this._registrationDateSpan.startFrom <= now && now <= this._registrationDateSpan.endAt
  }

  isRegClosed() {
    const now = new Date()
    return now > this._registrationDateSpan.endAt
  }

  get isNeedCheckIn() {
    return this._checkInDateSpan !== null
  }
}
