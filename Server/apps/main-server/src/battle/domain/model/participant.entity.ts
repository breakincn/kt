import { Athlete } from '../../../manage/domain/model/athlete.entity'
import { ValueObject } from '../../../shared/ddd/value-object'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export enum ParticipantTypeEnum {
  INDIVIDUAL = 'individual',
  TEAM = 'team'
}

export class ParticipantType extends ValueObject {
  private _name: ParticipantTypeEnum

  constructor(name: string) {
    super()
    switch (name) {
      case ParticipantTypeEnum.INDIVIDUAL:
        this._name = ParticipantTypeEnum.INDIVIDUAL
        break
      case ParticipantTypeEnum.TEAM:
        this._name = ParticipantTypeEnum.TEAM
        break
    }
  }

  get name(): ParticipantTypeEnum {
    return this._name
  }
}

export class Participant extends AggregateRoot {
  private _id: ID
  private _name: Text
  private _bibNo: Text
  private _isExempt: boolean
  private _initialRank: number | null
  private _type: ParticipantType
  private _representId: ID
  private _athletes: Athlete[]
  private _eventId: ID

  constructor(params: {
    id: ID
    name: Text
    bibNo: Text
    isExempt: boolean
    initialRank: number | null
    type: ParticipantType
    representId: ID
    athletes: Athlete[]
    eventId: ID
  }) {
    super()
    this._id = params.id
    this._name = params.name
    this._bibNo = params.bibNo
    this._isExempt = params.isExempt
    this._initialRank = params.initialRank
    this._type = params.type
    this._representId = params.representId
    this._athletes = params.athletes
    this._eventId = params.eventId
  }

  get id(): ID {
    return this._id
  }

  get name(): Text {
    return this._name
  }

  get bibNo(): Text {
    return this._bibNo
  }

  get isExempt(): boolean {
    return this._isExempt
  }

  get initialRank(): number | null {
    return this._initialRank
  }

  get type(): ParticipantType {
    return this._type
  }

  get representId(): ID {
    return this._representId
  }

  get athletes(): Athlete[] {
    return this._athletes
  }

  get eventId(): ID {
    return this._eventId
  }
}
