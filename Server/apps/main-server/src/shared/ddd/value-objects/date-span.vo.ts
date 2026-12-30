import { DateHelper } from '../../utils/date/date-helper'
import { DateTimeSpan } from './date-time-span.vo'

export class DateSpan extends DateTimeSpan {
  constructor(startFrom: Date, endAt: Date) {
    const startFromDate = new DateHelper(startFrom).date
    const endAtDate = new DateHelper(endAt).date
    super(startFromDate, endAtDate)
  }
}
