import dayjs from 'dayjs'
import advancedFormat from 'dayjs/plugin/advancedFormat'
import customParseFormat from 'dayjs/plugin/customParseFormat'

dayjs.extend(advancedFormat)
dayjs.extend(customParseFormat)

export class DateTimeHelper {
  static DATE_TIME_REG_EXP =
    /^(?=\d)(?:(?:1[6-9]|[2-9]\d)?\d\d([-.\/])(?:1[012]|0?[1-9])\1(?:31(?<!.(?:0[2469]|11))|(?:30|29)(?<!.02)|29(?=.0?2.(?:(?:(?:1[6-9]|[2-9]\d)?(?:0[48]|[2468][048]|[13579][26])|(?:(?:16|[2468][048]|[3579][26])00)))(?:\x20|$))|(?:2[0-8]|1\d|0?[1-9]))(?:(?=\x20\d)\x20|$))?(((0?[1-9]|1[012])(:[0-5]\d){0,2}(\x20[AP]M))|([01]\d|2[0-3])(:[0-5]\d){1,2})?\.?(\d+)$/

  private _dateTime: Date

  constructor(dateTime: Date | string | number) {
    if (!dayjs(dateTime).isValid()) {
      throw new Error('日期时间格式错误')
    }
    if (dateTime instanceof Date) {
      this._dateTime = new Date(
        dateTime.getFullYear(),
        dateTime.getMonth(),
        dateTime.getDate(),
        dateTime.getHours(),
        dateTime.getMinutes(),
        dateTime.getSeconds()
      )
      return
    }
    if (typeof dateTime === 'number') {
      const tmpDateTime = new Date(dateTime)
      this._dateTime = new Date(
        tmpDateTime.getFullYear(),
        tmpDateTime.getMonth(),
        tmpDateTime.getDate(),
        tmpDateTime.getHours(),
        tmpDateTime.getMinutes(),
        tmpDateTime.getSeconds()
      )
      return
    }

    if (typeof dateTime === 'string') {
      if (!DateTimeHelper.DATE_TIME_REG_EXP.test(dateTime)) {
        throw new Error('日期时间格式错误')
      }
      this._dateTime = new Date(dateTime)
    }
  }

  get date() {
    return this._dateTime
  }

  public formatToLocalDateTimeString(): string {
    return dayjs(this.date).format('YYYY-MM-DD HH:mm:ss')
  }
}
