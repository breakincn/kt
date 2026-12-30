import { BusinessErrorcode } from '../../exception/business-error-code'
import { BusinessException } from '../../exception/business.exception'
import { DateTimeHelper } from '../../utils/date/date-time-helper'
import { ValueObject } from '../value-object'
import { HttpStatus } from '@nestjs/common'

export class DateTimeSpan extends ValueObject {
  private _startFrom: Date
  private _endAt: Date

  constructor(startFrom: Date, endAt: Date) {
    if (startFrom > endAt) {
      throw new BusinessException({
        code: BusinessErrorcode.DATE_SPAN_INVALID,
        messageKey: 'error.DATE_SPAN_INVALID',
        statusCode: HttpStatus.BAD_REQUEST
      })
    }
    const startFromDateTime = new DateTimeHelper(startFrom).date
    const endAtDateTime = new DateTimeHelper(endAt).date
    super()
    this._startFrom = startFromDateTime
    this._endAt = endAtDateTime
  }

  get startFrom(): Date {
    return this._startFrom
  }

  get endAt(): Date {
    return this._endAt
  }

  isOverlap(dateSpan: DateTimeSpan) {
    return this.startFrom <= dateSpan.startFrom && this.endAt >= dateSpan.endAt
  }

  isIn(dateSpan: DateTimeSpan) {
    return dateSpan.isOverlap(this)
  }

  isBefore(dateSpan: DateTimeSpan) {
    return this.endAt < dateSpan.startFrom && this.startFrom < dateSpan.startFrom
  }

  isAfter(dateSpan: DateTimeSpan) {
    return this.startFrom > dateSpan.endAt && this.endAt > dateSpan.endAt
  }

  isRightIn(dateSpan: DateTimeSpan) {
    return (
      this.startFrom < dateSpan.startFrom &&
      this.endAt >= dateSpan.startFrom &&
      this.endAt < dateSpan.endAt
    )
  }

  isLeftIn(dateSpan: DateTimeSpan) {
    return (
      this.startFrom > dateSpan.startFrom &&
      this.startFrom <= dateSpan.endAt &&
      this.endAt > dateSpan.endAt
    )
  }
}
