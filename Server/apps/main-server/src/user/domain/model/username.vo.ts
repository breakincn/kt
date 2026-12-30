import { ValueObject } from '../../../shared/ddd/value-object'

export class Username extends ValueObject {
  static USERNAME_REGEX = /^(?=.{3,25}$)[a-zA-Z]+([_-]?[a-zA-Z0-9])*$/

  private _value: string

  constructor(value: string) {
    if (!Username.USERNAME_REGEX.test(value)) {
      throw new Error('Invalid username')
    }
    super()
    this._value = value
  }

  get value(): string {
    return this._value
  }
}
