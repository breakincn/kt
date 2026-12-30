import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../../shared/ddd/value-objects/text.vo'
import { ArenaStatusEnum } from '../../../type/arena-status.enum'
import { ArenaStatus } from './arena-status.vo'
import { Board } from './board.entity'
import { Cypher } from './cypher.entity'
import { AggregateRoot } from '@nestjs/cqrs'

export class Arena extends AggregateRoot {
  private _id: ID
  private _status: ArenaStatus
  private _matchId: ID
  private _unitId: ID | null
  private _boards: Board[]
  private _cyphers: Cypher[]

  constructor(params: {
    id: ID
    status: ArenaStatus
    matchId: ID
    unitId: ID | null
    boards: Board[]
    cyphers: Cypher[]
  }) {
    super()
    this._id = params.id
    this._status = params.status
    this._matchId = params.matchId
    this._unitId = params.unitId
    this._boards = params.boards
    this._cyphers = params.cyphers
  }

  get id(): ID {
    return this._id
  }

  get status(): ArenaStatus {
    return this._status
  }

  get matchId(): ID {
    return this._matchId
  }

  get unitId(): ID | null {
    return this._unitId
  }

  get boards(): Board[] {
    return this._boards
  }

  get cyphers(): Cypher[] {
    return this._cyphers
  }

  set cyphers(cyphers: Cypher[]) {
    this._cyphers = cyphers
  }

  public getBoard(boardId: string) {
    const board = this.boards.find((b) => b.id.value === boardId)
    if (!board) throw new Error('Board not found')
    return board
  }

  public addBoard(board: Board) {
    const isNameDup = this.boards.find((b) => b.name.content === board.name.content)
    if (isNameDup) throw new Error('Duplicate board name')
    this._boards.push(board)
  }

  public updateBoard(boardId: string, name: string) {
    const board = this.boards.find((b) => b.id.value === boardId)
    if (!board) throw new Error('Board not found')
    board.name = new Text(name)
  }

  public deleteBoard(board: Board) {
    this._boards = this.boards.filter((b) => b.id.value !== board.id.value)
  }

  public isBusy() {
    return this.status.name === ArenaStatusEnum.BUSY
  }

  public ready() {
    this._status = new ArenaStatus(ArenaStatusEnum.READY)
  }
}
