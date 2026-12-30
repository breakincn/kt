import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { Grade } from './grade.vo'
import { PhaseSchema } from './phase.schema.vo'

export class RoundRobinSchema extends PhaseSchema {
  constructor(grade: Grade) {
    super(grade)
  }

  get alias(): PhaseAliasEnum[] {
    return [PhaseAliasEnum.ROUND_ROBIN]
  }

  get promotion(): number {
    return 8
  }
}
