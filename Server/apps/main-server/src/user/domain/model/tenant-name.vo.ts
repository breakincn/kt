import { ValueObject } from '../../../shared/ddd/value-object'

export class TenantName extends ValueObject {
  private _value: string
  constructor(name: string) {
    super()
    this._value = name
  }

  get value(): string {
    return this._value
  }
}
