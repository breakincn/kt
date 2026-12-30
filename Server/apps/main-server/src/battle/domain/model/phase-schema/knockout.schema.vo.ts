import { ValueObject } from '../../../../shared/ddd/value-object'
import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { Grade } from './grade.vo'
import { PhaseSchema } from './phase.schema.vo'

export class Step extends ValueObject {
  private _rounds: number

  constructor(rounds: number) {
    super()
    this._rounds = rounds
  }

  get rounds(): number {
    return this._rounds
  }
}

export class KnockoutSchema extends PhaseSchema {
  private _steps: Step[]

  constructor(steps: Step[], grade: Grade) {
    super(grade)
    if (steps.length < 1) throw new Error('Invalid step configs')
    this._steps = steps
  }

  get participants(): number {
    return Math.pow(2, this._steps.length - 1)
  }

  get steps(): Step[] {
    return this._steps
  }

  get alias(): PhaseAliasEnum[] {
    return KnockoutSchema.genAlias(this._steps.length)
  }

  get promotion(): number {
    return 0
  }

  private static genAlias(layers: number): PhaseAliasEnum[] {
    const isLayersInteger = this.isInteger(layers)
    if (!isLayersInteger) throw new Error('Invalid step configs')
    if (layers < 1 || layers > 6) throw new Error('Invalid step configs')
    const result: PhaseAliasEnum[] = []
    for (let i = layers; i > 0; i--) {
      switch (i) {
        case 1:
          result.push(PhaseAliasEnum.KO_BRONZE)
          break
        case 2:
          result.push(PhaseAliasEnum.KO_GOLDEN)
          break
        case 3:
          result.push(PhaseAliasEnum.KO_SEMI_FINAL)
          break
        case 4:
          result.push(PhaseAliasEnum.KO_QUARTER_FINAL)
          break
        case 5:
          result.push(PhaseAliasEnum.KO_TOP_16)
          break
        case 6:
          result.push(PhaseAliasEnum.KO_TOP_32)
          break
        case 7:
          result.push(PhaseAliasEnum.KO_TOP_64)
          break
        default:
          throw new Error('Invalid layers')
      }
    }

    return result
  }

  private static isInteger(n: any) {
    return (n | 0) === n
  }
}
