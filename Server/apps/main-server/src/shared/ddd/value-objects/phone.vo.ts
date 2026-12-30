import { ValueObject } from '../value-object'

export class Phone extends ValueObject {
  static PHONE_REGEX =
    /^1(?:3\d{3}|5[^4\D]\d{2}|8\d{3}|7(?:[0-35-9]\d{2}|4(?:0\d|1[0-2]|9\d))|9[0-35-9]\d{2}|6[2567]\d{2}|4(?:(?:10|4[01])\d{3}|[68]\d{4}|[579]\d{2}))\d{6}$/

  private _number: string

  constructor(number: string) {
    if (!Phone.PHONE_REGEX.test(number)) {
      throw new Error('Invalid phone number')
    }
    super()
    this._number = number
  }

  get number(): string {
    return this._number
  }
}
