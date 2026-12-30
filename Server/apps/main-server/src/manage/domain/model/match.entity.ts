import { DateSpan } from '../../../shared/ddd/value-objects/date-span.vo'
import { DateTimeSpan } from '../../../shared/ddd/value-objects/date-time-span.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Location } from '../../../shared/ddd/value-objects/location.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { MatchStatusEnum } from '../../types/match-status.enum'
import { MatchStatus } from './enum-type-vo/match-status.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Match extends AggregateRoot {
  private readonly _id: ID
  private _name: Text
  private _visual: Photo | null
  private _competitionDate: DateTimeSpan
  private _location: Location | null
  private _status: MatchStatus
  private _seasonId: ID | null
  private _tenantId: ID

  constructor(props: {
    id: ID
    name: Text
    visual: Photo | null
    competitionDate: DateTimeSpan
    location: Location | null
    status: MatchStatus
    seasonId: ID | null
    tenantId: ID
  }) {
    super()
    this._id = props.id
    this._name = props.name
    this._visual = props.visual
    this._competitionDate = props.competitionDate
    this._status = props.status
    this._location = props.location
    this._seasonId = props.seasonId
    this._tenantId = props.tenantId
  }

  get status() {
    return this._status
  }

  setRunning() {
    if (this.isFinished()) throw new Error('Match is already finished')
    this._status = new MatchStatus(MatchStatusEnum.RUNNING)
  }

  get id() {
    return this._id
  }

  get name() {
    return this._name
  }

  set name(name: Text) {
    this._name = name
  }

  get visual() {
    return this._visual
  }

  set visual(visual: Photo | null) {
    this._visual = visual
  }

  get location() {
    return this._location
  }

  set location(location: Location | null) {
    this._location = location
  }

  get seasonId() {
    return this._seasonId
  }

  set seasonId(seasonId: ID | null) {
    if (!this.isNew()) throw new Error('Match is already started or finished, cannot change season')
    this._seasonId = seasonId
  }

  get tenantId() {
    return this._tenantId
  }

  get competitionDate() {
    return this._competitionDate
  }

  set competitionDate(competitionDate: DateTimeSpan) {
    if (!this.isNew()) throw new Error('Match is already started or finished, cannot change competition date')
    this._competitionDate = competitionDate
  }

  changeCompetitionDateTo(startFrom: Date, endAt: Date) {
    this._competitionDate = new DateSpan(startFrom, endAt)
  }

  isFinished() {
    const finishedStatus = new MatchStatus(MatchStatusEnum.FINISHED)
    return this._status.equals(finishedStatus)
  }

  isNew() {
    const newStatus = new MatchStatus(MatchStatusEnum.NEW)
    return this._status.equals(newStatus)
  }
}
