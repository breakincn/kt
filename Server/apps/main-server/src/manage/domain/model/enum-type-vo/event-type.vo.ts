import { ValueObject } from '../../../../shared/ddd/value-object'
import { EventTypeEnum } from '../../../types/event-type.enum'

export class EventType extends ValueObject {
  private _name: EventTypeEnum
  constructor(name: string) {
    switch (name) {
      case EventTypeEnum.SINGLE:
        super()
        this._name = EventTypeEnum.SINGLE
        break
      case EventTypeEnum.CREW:
        super()
        this._name = EventTypeEnum.CREW
        break
      default:
        throw new Error('Invalid event type')
    }
  }

  get name(): EventTypeEnum {
    return this._name
  }
}
