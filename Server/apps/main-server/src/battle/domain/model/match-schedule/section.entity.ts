import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { AggregateRoot } from '@nestjs/cqrs'

export class Section extends AggregateRoot {
  private _id: ID
  private _index: number
  private _phaseId: ID
  private _unitId: ID
  private _alias: PhaseAliasEnum
  private _cypher: number

  constructor(id: ID, index: number, phaseId: ID, unitId: ID, alias: PhaseAliasEnum, cypher: number) {
    super()
    this._id = id
    this._index = index
    this._phaseId = phaseId
    this._unitId = unitId
    this._alias = alias
    this._cypher = cypher
  }

  get id(): ID {
    return this._id
  }

  get index(): number {
    return this._index
  }

  get phaseId(): ID {
    return this._phaseId
  }

  get unitId(): ID {
    return this._unitId
  }

  get alias(): PhaseAliasEnum {
    return this._alias
  }

  get cypher(): number {
    return this._cypher
  }
}
