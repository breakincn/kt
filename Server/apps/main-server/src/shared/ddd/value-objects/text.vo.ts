import { ValueObject } from '../value-object'

export class Text extends ValueObject {
  private _content: string

  constructor(content: string) {
    super()
    this._content = content
  }

  get content(): string {
    return this._content
  }
}
