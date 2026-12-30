import { ValueObject } from '../../../../shared/ddd/value-object'
import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { Grade } from './grade.vo'

export abstract class PhaseSchema extends ValueObject {
  private _grade: Grade

  constructor(grade: Grade) {
    super()
    this._grade = grade
  }

  get grade(): Grade {
    return this._grade
  }

  abstract get promotion(): number
  abstract get alias(): PhaseAliasEnum[]
}
