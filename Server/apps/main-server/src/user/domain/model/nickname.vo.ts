import { ValueObject } from '../../../shared/ddd/value-object'

export class Nickname extends ValueObject {
  static NICKNAME_REGEX = /^[0-9a-zA-Z\u4E00-\u9FA5]+([_-]?[a-zA-Z0-9\u4E00-\u9FA5])*$/
  static NICKNAME_MAX_LENGTH = 20
  static NICKNAME_MIN_LENGTH = 2

  private _value: string

  constructor(name: string) {
    if (name.length > Nickname.NICKNAME_MAX_LENGTH || name.length < Nickname.NICKNAME_MIN_LENGTH) {
      throw new Error('Invalid nickname length, must be between 2 and 20')
    }
    if (!Nickname.NICKNAME_REGEX.test(name)) {
      throw new Error(
        'Invalid nickname, you can use letters, numbers, underscores and hyphens, but must start with a letter or number, and the length must be between 2 and 20'
      )
    }
    super()
    this._value = name
  }

  get value(): string {
    return this._value
  }
}
