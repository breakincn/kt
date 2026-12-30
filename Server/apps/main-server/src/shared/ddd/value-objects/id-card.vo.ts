import { Identity } from '../../utils/id-card-parser/identity'
import { ValueObject } from '../value-object'

export class IDCard extends ValueObject {
  private _identity: Identity

  constructor(number: string) {
    super()
    this._identity = new Identity(number)
  }

  get identity(): Identity {
    return this._identity
  }
}
