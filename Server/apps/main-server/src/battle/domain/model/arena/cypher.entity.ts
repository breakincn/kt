import { Official } from '../../../../manage/domain/model/official.entity'
import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Battle } from '../battle/battle.entity'
import { Board } from './board.entity'
import { AggregateRoot } from '@nestjs/cqrs'

export class Cypher extends AggregateRoot {
  private _id: ID
  private _index: number
  private _arenaId: ID
  private _officials: Official[]
  private _boards: Board[]
  private _finishedBattleSets: Battle[][]
  private _runningBattleSets: Battle[][]
  private _pendingBattleSets: Battle[][]

  constructor(
    id: ID,
    index: number,
    arenaId: ID,
    officials: Official[],
    boards: Board[],
    finishedBattles: Battle[][],
    runningBattles: Battle[][],
    pendingBattles: Battle[][]
  ) {
    super()
    this._id = id
    this._index = index
    this._arenaId = arenaId
    this._officials = officials
    this._boards = boards
    this._finishedBattleSets = finishedBattles
    this._runningBattleSets = runningBattles
    this._pendingBattleSets = pendingBattles
  }

  get id(): ID {
    return this._id
  }

  get index(): number {
    return this._index
  }

  get arenaId(): ID {
    return this._arenaId
  }

  get officials(): Official[] {
    return this._officials
  }

  get boards(): Board[] {
    return this._boards
  }

  get finishedBattleSets(): Battle[][] {
    return this._finishedBattleSets
  }

  get runningBattleSets(): Battle[][] {
    return this._runningBattleSets
  }

  get pendingBattleSets(): Battle[][] {
    return this._pendingBattleSets
  }

  set pendingBattleSets(pendingBattleSets: Battle[][]) {
    this._pendingBattleSets = pendingBattleSets
  }
}
