import { ValueObject } from '../../../shared/ddd/value-object'

export class BibNo extends ValueObject {
  static REGEX = /^([a-zA-Z-_]*)?(\d+)([a-zA-Z-_]*)?$/
  private _prefix: string | null
  private _suffix: string | null
  private _length: number
  private _number: number

  constructor(bibNo: string) {
    super()
    const groups = bibNo.match(BibNo.REGEX)
    if (!groups) {
      throw new Error('Invalid bibNo')
    }
    this._prefix = groups[1] || null
    this._suffix = groups[3] || null
    this._length = groups[2].length
    this._number = parseInt(groups[2])
  }

  get prefix(): string | null {
    return this._prefix
  }

  get suffix(): string | null {
    return this._suffix
  }

  get number(): number {
    return this._number
  }

  get length(): number {
    return this._length
  }

  toString(): string {
    return `${this._prefix || ''}${this._number.toString().padStart(this._length, '0')}${this._suffix || ''}`
  }
}
