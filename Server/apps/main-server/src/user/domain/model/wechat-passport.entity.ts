import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class WechatPassport extends AggregateRoot {
  private _openId: string
  private _unionId: string | null
  private _sessionKey: string
  private _userId: ID
  constructor(props: { openId: string; unionId: string | null; sessionKey: string; userId: ID }) {
    super()
    this._openId = props.openId
    this._unionId = props.unionId
    this._sessionKey = props.sessionKey
    this._userId = props.userId
  }

  get openId(): string {
    return this._openId
  }

  get unionId(): string | null {
    return this._unionId
  }

  get sessionKey(): string {
    return this._sessionKey
  }

  get userId(): ID {
    return this._userId
  }
}
