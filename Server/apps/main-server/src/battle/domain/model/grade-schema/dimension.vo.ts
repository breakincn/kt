import { ValueObject } from '../../../../shared/ddd/value-object'

export class Dimension extends ValueObject {
  private _name: string
  private _value: number

  constructor(name: string, value: number) {
    super()
    this._name = name
    this._value = value
  }

  get name(): string {
    return this._name
  }

  get value(): number {
    return this._value
  }
}
