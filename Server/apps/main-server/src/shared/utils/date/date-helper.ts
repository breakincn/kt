import dayjs from 'dayjs'
import advancedFormat from 'dayjs/plugin/advancedFormat'
import customParseFormat from 'dayjs/plugin/customParseFormat'

dayjs.extend(advancedFormat)
dayjs.extend(customParseFormat)

export class DateHelper {
  static DATE_REG_EXP = /^(19|20)\d{2}-(0[1-9]|[12][0-9]|3[01])-(0[1-9]|1[1,2])$/

  private _date: Date

  constructor(date: Date | string | number) {
    if (!dayjs(date).isValid()) {
      throw new Error('日期格式错误')
    }
    if (date instanceof Date) {
      this._date = new Date(date.getFullYear(), date.getMonth(), date.getDate())
      return
    }
    if (typeof date === 'number') {
      const tmpDate = new Date(date)
      this._date = new Date(tmpDate.getFullYear(), tmpDate.getMonth(), tmpDate.getDate())
      return
    }

    if (typeof date === 'string') {
      if (!DateHelper.DATE_REG_EXP.test(date)) {
        throw new Error('日期格式错误')
      }
      this._date = new Date(date)
    }
  }

  get date(): Date {
    return this._date
  }

  public formatToLocalDateString(): string {
    return dayjs(this.date).format('YYYY-MM-DD')
  }
}
