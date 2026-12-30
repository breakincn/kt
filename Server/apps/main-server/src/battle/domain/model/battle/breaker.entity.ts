import { ValueObject } from '../../../../shared/ddd/value-object'
import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export enum BreakerTypeEnum {
  HBD = 'hasBeenDetermined',
  TBD = 'toBeDetermined',
  BYE = 'bye'
}

export class BreakerType extends ValueObject {
  private _name: BreakerTypeEnum

  constructor(name: BreakerTypeEnum) {
    super()
    this._name = name
  }

  get name(): BreakerTypeEnum {
    return this._name
  }
}

export abstract class Breaker extends AggregateRoot {
  private _id: ID
  private _type: BreakerType
  private _battleId: ID

  constructor(id: ID, type: BreakerType, battleId: ID) {
    super()
    this._type = type
    this._id = id
    this._battleId = battleId
  }

  get id(): ID {
    return this._id
  }

  get type(): BreakerType {
    return this._type
  }

  get battleId(): ID {
    return this._battleId
  }
}
