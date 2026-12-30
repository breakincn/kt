export class PlayerCreatedEvent {
  private _playerUserId: string

  constructor(playerUserId: string) {
    this._playerUserId = playerUserId
  }

  get playerUserId(): string {
    return this._playerUserId
  }
}
