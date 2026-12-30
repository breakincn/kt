import { Match } from '../../../../manage/domain/model/match.entity'
import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { RunningStatusEnum } from '../../../type/running-status.enum'
import { RunningStatus } from '../running-status.vo'
import { Unit } from './unit.entity'
import { AggregateRoot } from '@nestjs/cqrs'

export class MatchSchedule extends AggregateRoot {
  private _id: ID
  private _status: RunningStatus
  private _match: Match
  private _units: Unit[]

  constructor(id: ID, status: RunningStatus, match: Match, units: Unit[]) {
    super()
    this._id = id
    this._status = status
    this._match = match
    this._units = units
  }

  get id(): ID {
    return this._id
  }

  get status(): RunningStatus {
    return this._status
  }

  setRunning() {
    if (this.isFinished()) throw new Error('MatchSchedule is already finished')
    this._status = new RunningStatus(RunningStatusEnum.RUNNING)
  }

  get match(): Match {
    return this._match
  }

  get units(): Unit[] {
    return this._units
  }

  changeUnitsTo(units: Unit[]) {
    this._units = units
  }

  isFinished() {
    return this.status.name === RunningStatusEnum.FINISHED
  }

  isNew() {
    return this.status.name === RunningStatusEnum.NEW
  }

  isRunning() {
    return this.status.name === RunningStatusEnum.RUNNING
  }

  executableUnit(): Unit {
    if (this.isFinished()) throw new Error('Match schedule is already finished')
    if (this.isNew()) {
      const firstUnit = this.units[0]
      if (!firstUnit) throw new Error('There is no unit')
      return firstUnit
    }
    if (this.isRunning()) {
      return this.findFirstNewUnit()
    }
    throw new Error('Invalid status')
  }

  private findFirstNewUnit() {
    const runningUnit = this.units.find((unit) => unit.isRunning())
    if (runningUnit) throw new Error('There is already running unit')
    const newUnit = this.units.find((unit) => unit.isNew())
    if (!newUnit) throw new Error('There is no new unit for running')
    return newUnit
  }
}
