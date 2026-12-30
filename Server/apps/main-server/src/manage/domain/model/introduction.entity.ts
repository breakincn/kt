import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { IntroductionType } from './enum-type-vo/introduction-type.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Introduction extends AggregateRoot {
  private _content: string
  private _type: IntroductionType
  private _ownerId: ID

  constructor(content: string, type: IntroductionType, ownerId: ID) {
    super()
    this._content = content
    this._type = type
    this._ownerId = ownerId
  }

  get content(): string {
    return this._content
  }

  changeContent(content: string) {
    this._content = content
  }

  get type(): IntroductionType {
    return this._type
  }

  get ownerId(): ID {
    return this._ownerId
  }
}
