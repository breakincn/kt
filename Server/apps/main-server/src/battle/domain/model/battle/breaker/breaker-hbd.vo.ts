import { ValueObject } from '../../../../../shared/ddd/value-object'
import ID from '../../../../../shared/ddd/value-objects/identifier.vo'
import { GroupMember } from '../../group/group-member.entity'
import { Breaker, BreakerType, BreakerTypeEnum } from '../breaker.entity'

export enum BreakerColorEnum {
  RED = 'red',
  BLUE = 'blue',
  TBD = 'toBeDetermined',
  NONE = 'none'
}

export class BreakerColor extends ValueObject {
  private _value: BreakerColorEnum

  constructor(value: BreakerColorEnum) {
    super()
    this._value = value
  }

  get value(): BreakerColorEnum {
    return this._value
  }
}

export class BreakerHBD extends Breaker {
  private _groupMember: GroupMember
  private _color: BreakerColor

  constructor(id: ID, groupMember: GroupMember, color: BreakerColor, battleId: ID) {
    super(id, new BreakerType(BreakerTypeEnum.HBD), battleId)
    this._groupMember = groupMember
    this._color = color
  }

  get groupMember(): GroupMember {
    return this._groupMember
  }

  get color(): BreakerColor {
    return this._color
  }
}
