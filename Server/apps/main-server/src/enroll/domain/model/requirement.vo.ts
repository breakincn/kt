import { ValueObject } from '../../../shared/ddd/value-object'
import { Birthday } from '../../../shared/ddd/value-objects/birthday.vo'
import { GenderEnum } from '../../../shared/types/gender.enum'

export class BirthdayRequirement extends ValueObject {
  private _startFrom: Birthday | null
  private _endAt: Birthday | null

  constructor(startFrom: Date | null, endAt: Date | null) {
    super()
    this._startFrom = startFrom ? new Birthday(startFrom) : null
    this._endAt = endAt ? new Birthday(endAt) : null
    if (this._startFrom && this._endAt && this._startFrom > this._endAt) {
      throw new Error('起始生日不能大于结束生日')
    }
  }

  get startFrom(): Birthday | null {
    return this._startFrom
  }

  get endAt(): Birthday | null {
    return this._endAt
  }
}

export class GenderRequirement extends ValueObject {
  private _name: GenderEnum

  constructor(name: string) {
    switch (name) {
      case GenderEnum.MALE:
      case '男':
        super()
        this._name = GenderEnum.MALE
        break
      case GenderEnum.FEMALE:
      case '女':
        super()
        this._name = GenderEnum.FEMALE
        break
      default:
        throw new Error('Sex 枚举值错误')
    }
  }

  get name(): GenderEnum {
    return this._name
  }
}

export class TeamMemberAmountRequirement extends ValueObject {
  private _min: number
  private _max: number

  constructor(min: number, max: number) {
    super()
    this._min = min
    this._max = max
  }

  get min(): number {
    return this._min
  }

  get max(): number {
    return this._max
  }
}

export class Requirement extends ValueObject {
  private _birthdayRequirement: BirthdayRequirement | null
  private _genderRequirement: GenderRequirement | null
  private _teamMemberAmountRequirement: TeamMemberAmountRequirement | null

  constructor(
    birthdayRequirement: BirthdayRequirement | null,
    genderRequirement: GenderRequirement | null,
    teamMemberAmountRequirement: TeamMemberAmountRequirement | null
  ) {
    super()
    this._birthdayRequirement = birthdayRequirement
    this._genderRequirement = genderRequirement
    this._teamMemberAmountRequirement = teamMemberAmountRequirement
  }

  get birthdayRequirement(): BirthdayRequirement | null {
    return this._birthdayRequirement
  }

  get genderRequirement(): GenderRequirement | null {
    return this._genderRequirement
  }

  get teamMemberAmountRequirement(): TeamMemberAmountRequirement | null {
    return this._teamMemberAmountRequirement
  }
}
