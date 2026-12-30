import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Grading } from '../model/battle/grading.entity'
import { Round } from '../model/battle/round.entity'
import { Summary } from '../model/battle/summary.vo'
import { Injectable } from '@nestjs/common'

@Injectable()
export class RoundFactory {
  constructor() {}

  public static create(id: string | null, battleId: string, index: number, gradings: Grading[], summaries: Summary[]) {
    return new Round(id ? new ID(id) : ID.generate(), new ID(battleId), index, gradings, summaries)
  }
}
