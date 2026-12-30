import { DateHelper } from '../../utils/date/date-helper'
import { ValueObject } from '../value-object'

export class Birthday extends ValueObject {
  private _date: Date

  constructor(date: Date) {
    super()
    this._date = new DateHelper(date).date
  }

  get date(): Date {
    return this._date
  }
}
