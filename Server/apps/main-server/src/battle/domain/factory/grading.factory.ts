import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Grading, Rating } from '../model/battle/grading.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class GradingFactory {
  constructor() {}

  public static create(id: string | null, refereeId: string, roundId: string, ratings: Rating[]) {
    return new Grading(id ? new ID(id) : ID.generate(), new ID(refereeId), new ID(roundId), ratings)
  }
}
