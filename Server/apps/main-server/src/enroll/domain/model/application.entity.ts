import { BibNo } from '../../../manage/domain/model/bib-number.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Phone } from '../../../shared/ddd/value-objects/phone.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { ApplicationStateEnum } from '../../types/application-state.enum'
import { ApplicationState } from './enum-type-vo/application-state.vo'
import { ApplicationType } from './enum-type-vo/application-type.vo'
import { Profile } from './profile.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Application extends AggregateRoot {
  private _id: ID
  private _state: ApplicationState
  private _bibNo: BibNo | null
  private _userId: ID | null
  private _activityId: ID
  private _name: Text
  private _phone: Phone
  private _type: ApplicationType
  private _representId: ID
  private _profiles: Profile[]

  constructor(props: {
    id: ID
    state: ApplicationState
    type: ApplicationType
    bibNo: BibNo | null
    userId: ID | null
    activityId: ID
    name: Text
    phone: Phone
    representId: ID
    profiles: Profile[]
  }) {
    super()
    this._id = props.id
    this._state = props.state
    this._type = props.type
    this._userId = props.userId
    this._activityId = props.activityId
    this._bibNo = props.bibNo
    this._name = props.name
    this._phone = props.phone
    this._representId = props.representId
    this._profiles = props.profiles
  }

  get id() {
    return this._id
  }

  get state() {
    return this._state
  }

  get userId() {
    return this._userId
  }

  get activityId() {
    return this._activityId
  }

  get type() {
    return this._type
  }

  get bibNo() {
    return this._bibNo
  }

  get representId() {
    return this._representId
  }

  get profiles() {
    return this._profiles
  }

  get name() {
    return this._name
  }

  get phone() {
    return this._phone
  }

  changeBibNoTo(bibNo: BibNo) {
    this._bibNo = bibNo
  }

  changeProfilesTo(profiles: Profile[]) {
    this._profiles = profiles
  }

  isPending() {
    return this._state.name === ApplicationStateEnum.PENDING
  }

  isNoShow() {
    return this._state.name === ApplicationStateEnum.NO_SHOW
  }

  toPending() {
    const oldState = this._state
    const newState = new ApplicationState(ApplicationStateEnum.PENDING)
    if (oldState.name !== ApplicationStateEnum.REJECTED) {
      throw new Error('Application is not rejected')
    }
    if (oldState.name === newState.name) {
      throw new Error('Application is already pending')
    }
    this._state = newState
  }

  toApprove() {
    const oldState = this._state
    const newState = new ApplicationState(ApplicationStateEnum.APPROVED)
    if (oldState.name !== ApplicationStateEnum.PENDING) {
      throw new Error('Application is not pending')
    }
    if (oldState.name === newState.name) {
      throw new Error('Application is already approved')
    }
    this._state = newState
    // this.apply(new ApplicationApprovedEvent(this._id))
  }

  toReject() {
    const oldState = this._state
    const newState = new ApplicationState(ApplicationStateEnum.REJECTED)
    if (oldState.name !== ApplicationStateEnum.PENDING) {
      throw new Error('Application is not pending')
    }
    if (oldState.name === newState.name) {
      throw new Error('Application is already rejected')
    }
    this._state = newState
  }

  toCheckIn() {
    const oldState = this._state
    const newState = new ApplicationState(ApplicationStateEnum.CHECKED_IN)
    if (oldState.name !== ApplicationStateEnum.NO_SHOW) {
      throw new Error('Application is not no show')
    }
    if (oldState.name === newState.name) {
      throw new Error('Application is already checked in')
    }
    this._state = newState
    // this.apply(new ApplicationCheckedInEvent(this._id))
  }

  toNoShow() {
    const oldState = this._state
    const newState = new ApplicationState(ApplicationStateEnum.NO_SHOW)
    if (oldState.name !== ApplicationStateEnum.PENDING) {
      throw new Error('Application is not pending')
    }
    if (oldState.name === newState.name) {
      throw new Error('Application is already no show')
    }
    this._state = newState
    // this.apply(new ApplicationNoShowEvent(this._id))
  }
}
