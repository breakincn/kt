import { ValueObject } from '../../../shared/ddd/value-object'
import { nanoIdGenerator } from '../../../shared/utils/nanoId/nano-generator'
import dayjs from 'dayjs'

export class Invite extends ValueObject {
  private _code: string
  private _expireAt: Date

  constructor(props: { code: string; expireAt: Date }) {
    super()
    this._code = props.code
    this._expireAt = props.expireAt
  }

  get code(): string {
    return this._code
  }

  get expireAt(): Date {
    return this._expireAt
  }

  public isExpired(): boolean {
    return this._expireAt < new Date()
  }

  public isNotExpired(): boolean {
    return this._expireAt >= new Date()
  }

  static generateNew() {
    const code = nanoIdGenerator(8)
    const expireAt = dayjs().add(7, 'day').toDate()
    return new Invite({ code, expireAt })
  }
}
