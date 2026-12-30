import { ValueObject } from '../value-object'
import { monotonicFactory } from 'ulid'

const ulid = monotonicFactory()

export default class ID extends ValueObject {
  private _value: string

  constructor(value: string) {
    super()
    this._value = value
  }

  static generate(): ID {
    const newId = ulid(Date.now())
    return new ID(newId)
  }

  get value(): string {
    return this._value
  }
}
