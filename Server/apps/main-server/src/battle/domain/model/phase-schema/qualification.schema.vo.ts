import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { Grade } from './grade.vo'
import { PhaseSchema } from './phase.schema.vo'

export class QualificationSchema extends PhaseSchema {
  private _rounds: number
  private _promotion: number

  constructor(promotion: number, rounds: number, grade: Grade) {
    super(grade)
    if (promotion! <= 0) throw new Error('Invalid promotion')
    if (promotion! !== 1 && promotion! % 2 !== 0) throw new Error('Invalid promotion')
    if (rounds < 1 || rounds > 3) throw new Error('Invalid rounds, must be 1, 2 or 3')
    this._rounds = rounds
    this._promotion = promotion
  }

  get promotion(): number {
    return this._promotion
  }

  get participants(): number {
    return this.promotion * 2
  }

  get rounds(): number {
    return this._rounds
  }

  get alias(): PhaseAliasEnum[] {
    return [PhaseAliasEnum.QUALIFICATION]
  }
}
