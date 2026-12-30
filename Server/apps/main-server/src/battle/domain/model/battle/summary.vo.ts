import { ValueObject } from '../../../../shared/ddd/value-object'

export class Summary extends ValueObject {
  private _breakerId: string
  private _score: number | null
  private _round: number | null
  private _vote: number | null

  constructor(breakerId: string, score: number | null, round: number | null, vote: number | null) {
    super()
    this._breakerId = breakerId
    this._score = score
    this._round = round
    this._vote = vote
  }

  get breakerId(): string {
    return this._breakerId
  }

  get score(): number | null {
    return this._score
  }

  get round(): number | null {
    return this._round
  }

  get vote(): number | null {
    return this._vote
  }
}
