import { ValueObject } from '../../../../shared/ddd/value-object'
import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { RunningStatus } from '../running-status.vo'
import { Breaker } from './breaker.entity'
import { Referee } from './referee.entity'
import { Round } from './round.entity'
import { Summary } from './summary.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export enum BattleTypeEnum {
  SOLO = 'solo',
  VERSUS = 'versus'
}

export class BattleType extends ValueObject {
  private _name: BattleTypeEnum

  constructor(name: BattleTypeEnum) {
    super()
    this._name = name
  }

  get name(): BattleTypeEnum {
    return this._name
  }
}

export class Battle extends AggregateRoot {
  private _id: ID
  private _status: RunningStatus
  private _index: number
  private _type: BattleType
  private _referees: Referee[]
  private _breakers: Breaker[]
  private _rounds: Round[]
  private _summaries: Summary[]
  private _groupId: ID
  private _phaseId: ID
  private _phaseAlias: PhaseAliasEnum
  private _startFrom: Date | null
  private _endAt: Date | null

  constructor(props: {
    id: ID
    status: RunningStatus
    index: number
    type: BattleType
    referees: Referee[]
    breakers: Breaker[]
    rounds: Round[]
    summaries: Summary[]
    groupId: ID
    phaseId: ID
    phaseAlias: PhaseAliasEnum
    startFrom: Date | null
    endAt: Date | null
  }) {
    super()
    this._id = props.id
    this._status = props.status
    this._index = props.index
    this._type = props.type
    this._referees = props.referees
    this._breakers = props.breakers
    this._rounds = props.rounds
    this._summaries = props.summaries
    this._groupId = props.groupId
    this._phaseId = props.phaseId
    this._phaseAlias = props.phaseAlias
    this._startFrom = props.startFrom
    this._endAt = props.endAt
  }

  get id(): ID {
    return this._id
  }

  get status(): RunningStatus {
    return this._status
  }

  get index(): number {
    return this._index
  }

  get type(): BattleType {
    return this._type
  }

  get referees(): Referee[] {
    return this._referees
  }

  get breakers(): Breaker[] {
    return this._breakers
  }

  get rounds(): Round[] {
    return this._rounds
  }

  get summaries(): Summary[] {
    return this._summaries
  }

  get groupId(): ID {
    return this._groupId
  }

  get phaseId(): ID {
    return this._phaseId
  }

  get phaseAlias(): PhaseAliasEnum {
    return this._phaseAlias
  }

  get startFrom(): Date | null {
    return this._startFrom
  }

  get endAt(): Date | null {
    return this._endAt
  }
}
