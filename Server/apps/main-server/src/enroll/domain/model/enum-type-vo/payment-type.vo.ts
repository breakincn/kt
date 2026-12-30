import { ValueObject } from '../../../../shared/ddd/value-object'
import { PaymentTypeEnum } from '../../../types/payment-type.enum'

export class PaymentType extends ValueObject {
  private _name: PaymentTypeEnum
  constructor(name: string) {
    switch (name) {
      case PaymentTypeEnum.FREE:
        super()
        this._name = PaymentTypeEnum.FREE
        break
      case PaymentTypeEnum.CUSTOM:
        super()
        this._name = PaymentTypeEnum.CUSTOM
        break
      default:
        throw new Error('ChargingType 枚举值错误')
    }
  }

  get name() {
    return this._name
  }
}
