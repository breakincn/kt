import { ValueObject } from '../value-object'
import * as countries from 'i18n-iso-countries'

export class Country extends ValueObject {
  private _isoAlpha2: string

  constructor(isoAlpha2: string) {
    if (!countries.isValid(isoAlpha2)) {
      throw new Error('Invalid country code')
    }
    super()
    this._isoAlpha2 = isoAlpha2
  }

  get isoAlpha2() {
    return this._isoAlpha2
  }
}
