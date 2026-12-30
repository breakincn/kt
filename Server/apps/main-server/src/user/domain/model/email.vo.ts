import { ValueObject } from '../../../shared/ddd/value-object'

export class Email extends ValueObject {
  static EMAIL_REGEX = /^((?!\.)[\w\-_.]*[^.])(@\w+)(\.\w+(\.\w+)?[^.\W])$/
  private _address: string

  constructor(address: string) {
    if (!Email.EMAIL_REGEX.test(address)) {
      throw new Error('Invalid email')
    }
    super()
    this._address = address
  }

  get address(): string {
    return this._address
  }
}
