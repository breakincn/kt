export class MatchCreatedEvent {
  private _matchId: string

  constructor(matchId: string) {
    this._matchId = matchId
  }

  get matchId(): string {
    return this._matchId
  }
}
