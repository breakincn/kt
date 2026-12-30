import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Platform } from './platform.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class RefreshToken extends AggregateRoot {
  private _token: string
  private _platform: Platform
  private _userId: ID

  constructor(props: { token: string; platform: Platform; userId: ID }) {
    super()
    this._token = props.token
    this._platform = props.platform
    this._userId = props.userId
  }

  get token(): string {
    return this._token
  }

  get platform(): Platform {
    return this._platform
  }

  get userId(): ID {
    return this._userId
  }
}
