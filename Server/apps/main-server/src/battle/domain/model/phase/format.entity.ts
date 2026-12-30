import { Event } from '../../../../manage/domain/model/event.entity'
import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { RunningStatus } from '../running-status.vo'
import { Phase } from './phase.entity'
import { AggregateRoot } from '@nestjs/cqrs'
import _ from 'lodash'

export class Format extends AggregateRoot {
  private _id: ID
  private _event: Event
  private _phases: Phase[]
  private _status: RunningStatus

  constructor(id: ID, event: Event, phases: Phase[], status: RunningStatus) {
    super()
    this._id = id
    this._event = event
    this._phases = phases
    this._status = status
  }

  get id(): ID {
    return this._id
  }

  get event(): Event {
    return this._event
  }

  get phases(): Phase[] {
    return this._phases
  }

  get status(): RunningStatus {
    return this._status
  }

  changePhasesTo(phases: Phase[]) {
    const oldPhases = this._phases
    const newPhases = phases
    this.validCompare(oldPhases, newPhases)
    this._phases = phases
  }

  prevPhase(phaseId: string): Phase | null
  prevPhase(phase: Phase): Phase | null
  prevPhase(phaseIdOrPhase: string | Phase): Phase | null {
    let index: number
    if (typeof phaseIdOrPhase === 'string') index = this._phases.findIndex((p) => p.id.value === phaseIdOrPhase)
    else index = this._phases.findIndex((p) => p.id.value === phaseIdOrPhase.id.value)
    if (index === -1) throw new Error('Invalid phase')
    return this._phases[index - 1] || null
  }

  nextPhase(phaseId: string): Phase | null
  nextPhase(phase: Phase): Phase | null
  nextPhase(phaseIdOrPhase: string | Phase): Phase | null {
    let index: number
    if (typeof phaseIdOrPhase === 'string') index = this._phases.findIndex((p) => p.id.value === phaseIdOrPhase)
    else index = this._phases.findIndex((p) => p.id.value === phaseIdOrPhase.id.value)
    if (index === -1) throw new Error('Invalid phase')
    return this._phases[index + 1] || null
  }

  private validCompare(oldPhases: Phase[], newPhases: Phase[]) {
    const src = oldPhases.reduce<{ id: string; index: number }[]>((prev, curr, index) => {
      if (!curr.isNew()) prev.push({ id: curr.id.value, index })
      return prev
    }, [])
    const des = newPhases.reduce<{ id: string; index: number }[]>((prev, curr, index) => {
      if (!curr.isNew()) prev.push({ id: curr.id.value, index })
      return prev
    }, [])
    if (!_.isEqual(src, des)) throw new Error('Invalid phases, should not change running or finished phases')
  }
}
