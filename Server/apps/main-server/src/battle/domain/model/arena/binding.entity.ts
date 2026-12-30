import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Board } from './board.entity'
import { Cypher } from './cypher.entity'
import { AggregateRoot } from '@nestjs/cqrs'

export class Binding extends AggregateRoot {
  private _id: ID
  private _arenaId: ID
  private _board: Board
  private _cypher: Cypher

  constructor(id: ID, arenaId: ID, board: Board, cypher: Cypher) {
    super()
    this._id = id
    this._arenaId = arenaId
    this._board = board
    this._cypher = cypher
  }

  get id(): ID {
    return this._id
  }

  get arenaId(): ID {
    return this._arenaId
  }

  get board(): Board {
    return this._board
  }

  get cypher(): Cypher {
    return this._cypher
  }
}
