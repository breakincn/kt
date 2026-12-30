import { ValueObject } from '../../../../shared/ddd/value-object'
import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../../shared/ddd/value-objects/text.vo'
import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { PhaseTypeEnum } from '../../../type/phase-type.enum'
import { RunningStatusEnum } from '../../../type/running-status.enum'
import { GroupMember } from '../group/group-member.entity'
import { Group } from '../group/group.entity'
import { PhaseSchema } from '../phase-schema/phase.schema.vo'
import { RunningStatus } from '../running-status.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class PhaseType extends ValueObject {
  private _name: PhaseTypeEnum

  constructor(name: string) {
    super()
    switch (name) {
      case PhaseTypeEnum.SELECTION:
        this._name = PhaseTypeEnum.SELECTION
        break
      case PhaseTypeEnum.QUALIFICATION:
        this._name = PhaseTypeEnum.QUALIFICATION
        break
      case PhaseTypeEnum.ROUND_ROBIN:
        this._name = PhaseTypeEnum.ROUND_ROBIN
        break
      case PhaseTypeEnum.KNOCKOUT:
        this._name = PhaseTypeEnum.KNOCKOUT
        break
      case PhaseTypeEnum.SEVEN_TO_SMOKE:
        this._name = PhaseTypeEnum.SEVEN_TO_SMOKE
        break
      case PhaseTypeEnum.COUNTRY_BATTLE:
        this._name = PhaseTypeEnum.COUNTRY_BATTLE
        break
      case PhaseTypeEnum.SOLO_STANDINGS:
        this._name = PhaseTypeEnum.SOLO_STANDINGS
        break
      default:
        throw new Error('Invalid phase type')
    }
  }

  get name(): PhaseTypeEnum {
    return this._name
  }
}

export abstract class Phase extends AggregateRoot {
  private _id: ID
  private _name: Text
  private _index: number
  private _status: RunningStatus
  private _type: PhaseType
  private _schema: PhaseSchema
  private _alias: PhaseAliasEnum[]
  private _eventId: ID
  private _formatId: ID
  private _groups: Group[]

  constructor(props: {
    id: ID
    name: Text
    index: number
    status: RunningStatus
    type: PhaseType
    schema: PhaseSchema
    alias: PhaseAliasEnum[]
    eventId: ID
    formatId: ID
    groups: Group[]
  }) {
    super()
    this._id = props.id
    this._name = props.name
    this._index = props.index
    this._status = props.status
    this._type = props.type
    this._schema = props.schema
    this._alias = props.alias
    this._eventId = props.eventId
    this._formatId = props.formatId
    this._groups = props.groups
  }

  get id(): ID {
    return this._id
  }

  get name(): Text {
    return this._name
  }

  set name(name: Text) {
    this._name = name
  }

  get index(): number {
    return this._index
  }

  set index(index: number) {
    this._index = index
  }

  isFirstPhase(): boolean {
    return this._index === 0
  }

  get status(): RunningStatus {
    return this._status
  }

  setRunning() {
    if (this.isFinished()) throw new Error('Phase is already finished')
    this._status = new RunningStatus(RunningStatusEnum.RUNNING)
  }

  isRunning(): boolean {
    return this._status.name === RunningStatusEnum.RUNNING
  }

  isFinished(): boolean {
    return this._status.name === RunningStatusEnum.FINISHED
  }

  get type(): PhaseType {
    return this._type
  }

  get schema(): PhaseSchema {
    return this._schema
  }

  set schema(schema: PhaseSchema) {
    this._schema = schema
  }

  get alias(): PhaseAliasEnum[] {
    return this._alias
  }

  get eventId(): ID {
    return this._eventId
  }

  get formatId(): ID {
    return this._formatId
  }

  get groups(): Group[] {
    return this._groups
  }

  get promoters(): GroupMember[][] {
    const numOfPromoters = this._schema.promotion
    const numOfPromotersPerGroup = numOfPromoters / this._groups.length
    return this._groups.map((group) => {
      const members = group.sortedMembers
      return members.slice(0, numOfPromotersPerGroup)
    })
  }

  isNew(): boolean {
    return this._status.name === RunningStatusEnum.NEW
  }
}
