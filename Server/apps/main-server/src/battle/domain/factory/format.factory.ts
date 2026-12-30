import { Event } from '../../../manage/domain/model/event.entity'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { RunningStatusEnum } from '../../type/running-status.enum'
import { Format } from '../model/phase/format.entity'
import { Phase } from '../model/phase/phase.entity'
import { RunningStatus } from '../model/running-status.vo'
import { Injectable } from '@nestjs/common'

@Injectable()
export class FormatFactory {
  constructor() {}

  public static create(id: string | null, event: Event, phases: Phase[], status: RunningStatusEnum) {
    return new Format(id ? new ID(id) : ID.generate(), event, phases, new RunningStatus(status))
  }

  public create(event: Event) {
    return FormatFactory.create(null, event, [], RunningStatusEnum.NEW)
  }
}
