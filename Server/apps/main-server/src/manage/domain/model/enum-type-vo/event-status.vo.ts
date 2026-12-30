import { ValueObject } from '../../../../shared/ddd/value-object'
import { EventStatusEnum } from '../../../types/event-status.enum'

export class EventStatus extends ValueObject {
  private _name: EventStatusEnum

  constructor(name: string) {
    super()
    switch (name) {
      case EventStatusEnum.NEW:
        this._name = EventStatusEnum.NEW
        break
      case EventStatusEnum.RUNNING:
        this._name = EventStatusEnum.RUNNING
        break
      case EventStatusEnum.FINISHED:
        this._name = EventStatusEnum.FINISHED
        break
      default:
        throw new Error('Invalid status')
    }
  }

  get name(): EventStatusEnum {
    return this._name
  }
}
