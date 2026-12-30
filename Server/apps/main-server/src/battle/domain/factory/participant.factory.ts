import { Athlete } from '../../../manage/domain/model/athlete.entity'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { Participant, ParticipantType, ParticipantTypeEnum } from '../model/participant.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class ParticipantFactory {
  constructor() {}

  static create(params: {
    id: string | null
    name: string
    bibNo: string
    isExempt: boolean
    initialRank: number | null
    type: ParticipantTypeEnum
    representId: string
    athletes: Athlete[]
    eventId: string
  }) {
    return new Participant({
      id: params.id ? new ID(params.id) : ID.generate(),
      name: new Text(params.name),
      bibNo: new Text(params.bibNo),
      isExempt: params.isExempt,
      initialRank: params.initialRank,
      type: new ParticipantType(params.type),
      representId: new ID(params.representId),
      athletes: params.athletes,
      eventId: new ID(params.eventId)
    })
  }

  public create(params: {
    name: string
    bibNo: string
    type: ParticipantTypeEnum
    representId: string
    athletes: Athlete[]
    eventId: string
  }) {
    return ParticipantFactory.create({
      id: null,
      isExempt: false,
      initialRank: null,
      ...params
    })
  }
}
