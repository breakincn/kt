import { ValueObject } from '../../../shared/ddd/value-object'
import * as crypto from 'crypto'

export class HashedPassword extends ValueObject {
  private _hashedPasswordStr: string

  constructor(hashedPasswordStr: string) {
    super()
    this._hashedPasswordStr = hashedPasswordStr
  }

  static fromPlainPassword(plainPassword: string): HashedPassword {
    const md5 = crypto.createHash('md5')
    return new HashedPassword(md5.update(plainPassword).digest('hex'))
  }

  get hashedPasswordStr(): string {
    return this._hashedPasswordStr
  }
}
