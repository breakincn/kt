import { ValueObject } from '../../../../shared/ddd/value-object'
import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Dimension } from '../grade-schema/dimension.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class RatingDetail extends ValueObject {
  private _dimension: Dimension
  private _score: number

  constructor(dimension: Dimension, score: number) {
    super()
    this._dimension = dimension
    this._score = score
  }

  get dimension(): Dimension {
    return this._dimension
  }

  get score(): number {
    return this._score
  }
}

export class Rating extends ValueObject {
  private _breakerId: string
  private _details: RatingDetail[]

  constructor(breakerId: string, details: RatingDetail[]) {
    super()
    this._breakerId = breakerId
    this._details = details
  }

  get breakerId(): string {
    return this._breakerId
  }

  get details(): RatingDetail[] {
    return this._details
  }
}

export class Grading extends AggregateRoot {
  private _id: ID
  private _refereeId: ID
  private _roundId: ID
  private _ratings: Rating[]

  constructor(id: ID, refereeId: ID, roundId: ID, ratings: Rating[]) {
    super()
    this._id = id
    this._roundId = roundId
    this._refereeId = refereeId
    this._ratings = ratings
  }

  get id(): ID {
    return this._id
  }

  get refereeId(): ID {
    return this._refereeId
  }

  get roundId(): ID {
    return this._roundId
  }

  get ratings(): Rating[] {
    return this._ratings
  }
}
