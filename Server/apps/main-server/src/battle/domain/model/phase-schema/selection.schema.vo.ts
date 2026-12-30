import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { Grade } from './grade.vo'
import { PhaseSchema } from './phase.schema.vo'

export class SelectionSchema extends PhaseSchema {
  private _onFloor: number
  private _promotion: number

  constructor(promotion: number, onFloor: number, grade: Grade) {
    super(grade)
    if (promotion <= 0) throw new Error('Invalid promotion')
    if (onFloor < 1 || onFloor > 5) throw new Error('Invalid onFloor')
    this._onFloor = onFloor
    this._promotion = promotion
  }

  get onFloor(): number {
    return this._onFloor
  }

  get promotion(): number {
    return this._promotion
  }

  get alias(): PhaseAliasEnum[] {
    return [PhaseAliasEnum.SELECTION]
  }
}
