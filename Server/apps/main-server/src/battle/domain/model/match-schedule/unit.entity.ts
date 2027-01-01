import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { RunningStatusEnum } from '../../../type/running-status.enum'
import { RunningStatus } from '../running-status.vo'
import { ArenaSchema } from './arena-schema.vo'
import { Section } from './section.entity'
import { AggregateRoot } from '@nestjs/cqrs'

export class Unit extends AggregateRoot {
  private _id: ID
  private _matchId: ID
  private _index: number
  private _expectedStartFrom: Date | null
  private _expectedEndAt: Date | null
  private _actualStartFrom: Date | null
  private _actualEndAt: Date | null
  private _status: RunningStatus
  private _sections: Section[]
  private _arenaSchema: ArenaSchema | null
  private _tenantId: ID
  private _scheduleId: ID

  constructor(params: {
    id: ID
    index: number
    matchId: ID
    expectedStartFrom: Date | null
    expectedEndAt: Date | null
    actualStartFrom: Date | null
    actualEndAt: Date | null
    status: RunningStatus
    sections: Section[]
    arenaSchema: ArenaSchema | null
    tenantId: ID
    scheduleId: ID
  }) {
    super()
    this._id = params.id
    this._index = params.index
    this._matchId = params.matchId
    this._expectedStartFrom = params.expectedStartFrom
    this._expectedEndAt = params.expectedEndAt
    this._actualStartFrom = params.actualStartFrom
    this._actualEndAt = params.actualEndAt
    this._status = params.status
    this._sections = params.sections
    this._arenaSchema = params.arenaSchema
    this._tenantId = params.tenantId
    this._scheduleId = params.scheduleId
  }

  get id(): ID {
    return this._id
  }

  get index(): number {
    return this._index
  }

  get matchId(): ID {
    return this._matchId
  }

  get expectedStartFrom(): Date | null {
    return this._expectedStartFrom
  }

  get expectedEndAt(): Date | null {
    return this._expectedEndAt
  }

  get actualStartFrom(): Date | null {
    return this._actualStartFrom
  }

  get actualEndAt(): Date | null {
    return this._actualEndAt
  }

  get status(): RunningStatus {
    return this._status
  }

  get sections(): Section[] {
    return this._sections
  }

  get arenaSchema(): ArenaSchema | null {
    return this._arenaSchema
  }

  set arenaSchema(arenaSchema: ArenaSchema) {
    this._arenaSchema = arenaSchema
  }

  get tenantId(): ID {
    return this._tenantId
  }

  get scheduleId(): ID {
    return this._scheduleId
  }

  isNew() {
    return this._status.name === RunningStatusEnum.NEW
  }

  isRunning() {
    return this._status.name === RunningStatusEnum.RUNNING
  }

  setRunning() {
    this._status = new RunningStatus(RunningStatusEnum.RUNNING)
  }

  /**
   * 编排阶段修改已有单元。仅「未生成场次」的单元允许改，
   * 已开跑/已结束的单元改阶段会与已生成的场次、裁判编排冲突。
   */
  changePlanTo(plan: {
    index: number
    expectedStartFrom: Date | null
    expectedEndAt: Date | null
    sections: Section[]
    arenaSchema: ArenaSchema | null
  }) {
    if (!this.isNew()) throw new Error('单元已生成场次，不能修改')
    this._index = plan.index
    this._expectedStartFrom = plan.expectedStartFrom
    this._expectedEndAt = plan.expectedEndAt
    this._sections = plan.sections
    this._arenaSchema = plan.arenaSchema
  }
}
