import { ValueObject } from '../../../shared/ddd/value-object'

export class BibNoSpec extends ValueObject {
  private readonly _prefix: string | null
  private readonly _suffix: string | null
  private readonly _startNo: number
  private readonly _endNo: number

  static REGEX = /^[a-zA-Z-_]+$/g

  constructor(startNo: number, endNo: number, prefix: string | null, suffix: string | null) {
    super()
    if (prefix === null) {
      prefix = null
    } else {
      if (!prefix.match(BibNoSpec.REGEX)) {
        throw new Error('Invalid prefix')
      }
      this._prefix = prefix
    }
    if (suffix === null) {
      suffix = null
    } else {
      if (!suffix.match(BibNoSpec.REGEX)) {
        throw new Error('Invalid suffix')
      }
      this._suffix = suffix
    }
    if (startNo <= 0 || endNo <= 0) {
      throw new Error('Invalid startNo')
    }
    if (startNo >= endNo) {
      throw new Error('startNo should be less than endNo')
    }
    this._startNo = startNo
    this._endNo = endNo
  }

  get prefix(): string | null {
    return this._prefix
  }

  get suffix(): string | null {
    return this._suffix
  }

  get startNo(): number {
    return this._startNo
  }

  get endNo(): number {
    return this._endNo
  }
}
