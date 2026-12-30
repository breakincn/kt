import ID from '../../../../../shared/ddd/value-objects/identifier.vo'
import { Breaker, BreakerType, BreakerTypeEnum } from '../breaker.entity'

export class BreakerTBD extends Breaker {
  constructor(id: ID, battleId: ID) {
    super(id, new BreakerType(BreakerTypeEnum.TBD), battleId)
  }
}
