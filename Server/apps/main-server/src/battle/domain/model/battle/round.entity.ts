import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Grading } from './grading.entity'
import { Summary } from './summary.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Round extends AggregateRoot {
  private _id: ID
  private _battleId: ID
  private _index: number
  private _gradings: Grading[]
  private _summaries: Summary[]

  constructor(id: ID, battleId: ID, index: number, gradings: Grading[], summaries: Summary[]) {
    super()
    this._id = id
    this._battleId = battleId
    this._index = index
    this._gradings = gradings
    this._summaries = summaries
  }

  get id(): ID {
    return this._id
  }

  get battleId(): ID {
    return this._battleId
  }

  get index(): number {
    return this._index
  }

  get gradings(): Grading[] {
    return this._gradings
  }

  get summaries(): Summary[] {
    return this._summaries
  }
}
