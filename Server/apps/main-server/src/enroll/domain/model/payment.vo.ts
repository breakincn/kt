import { ValueObject } from '../../../shared/ddd/value-object'
import { PaymentTypeEnum } from '../../types/payment-type.enum'
import { PaymentType } from './enum-type-vo/payment-type.vo'

export class Payment extends ValueObject {
  private _paymentType: PaymentType
  private _fee: number | null

  constructor(paymentType: PaymentTypeEnum, fee: number | null) {
    if (paymentType === PaymentTypeEnum.CUSTOM) {
      if (!fee) {
        throw new Error('请输入收费金额')
      } else {
        super()
        this._paymentType = new PaymentType(paymentType)
        this._fee = fee
      }
    } else if (paymentType === PaymentTypeEnum.FREE) {
      super()
      this._paymentType = new PaymentType(paymentType)
      this._fee = null
    } else {
      throw new Error('ChargingType 枚举值错误')
    }
  }

  get paymentType() {
    return this._paymentType.name
  }

  get fee() {
    return this._fee
  }
}
