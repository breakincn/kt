import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Phone } from '../../../shared/ddd/value-objects/phone.vo'
import { Avatar } from './avatar.vo'
import { TenantName } from './tenant-name.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Tenant extends AggregateRoot {
  public readonly id: ID
  private _name: TenantName
  private _phone: Phone | null
  private _avatar: Avatar | null

  constructor(props: { id: ID; name: TenantName; phone: Phone | null; avatar: Avatar | null }) {
    super()
    this.id = props.id
    this._name = props.name
    this._phone = props.phone
    this._avatar = props.avatar
  }

  get name() {
    return this._name
  }

  setName(name: string) {
    this._name = new TenantName(name)
  }

  get phone() {
    return this._phone
  }

  setPhone(phone: string) {
    this._phone = new Phone(phone)
  }

  get avatar() {
    return this._avatar
  }

  setAvatar(avatar: string) {
    this._avatar = new Avatar(avatar)
  }
}
