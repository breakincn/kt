import { ValueObject } from '../../../shared/ddd/value-object'

export class BibNoSpec extends ValueObject {
  private readonly _prefix: string | null
  private readonly _suffix: string | null
  private readonly _startNo: number
  private readonly _endNo: number

  static REGEX = /^[a-zA-Z-_]+$/

  constructor(startNo: number, endNo: number, prefix: string | null, suffix: string | null) {
    super()
    // 空串与 undefined 一律按「不设置」处理：Web 后台留空输入框时传的是空串，
    // 旧实现会直接抛 Invalid prefix / Invalid suffix，导致项目无法保存
    this._prefix = BibNoSpec.normalizeAffix(prefix)
    this._suffix = BibNoSpec.normalizeAffix(suffix)
    if (!Number.isInteger(startNo) || !Number.isInteger(endNo)) {
      throw new Error('Invalid startNo')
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

  private static normalizeAffix(value: string | null | undefined): string | null {
    if (value === null || value === undefined) return null
    const trimmed = String(value).trim()
    if (!trimmed) return null
    if (!trimmed.match(BibNoSpec.REGEX)) {
      throw new Error('Invalid prefix')
    }
    return trimmed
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
