import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class CodePassport extends AggregateRoot {
  private _code: string
  private _userId: ID
  constructor(props: { code: string; userId: ID }) {
    super()
    this._code = props.code
    this._userId = props.userId
  }

  get code(): string {
    return this._code
  }

  get userId(): ID {
    return this._userId
  }
}
