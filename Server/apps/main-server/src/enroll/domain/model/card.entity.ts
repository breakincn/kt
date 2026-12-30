import { IDCard } from '../../../shared/ddd/value-objects/id-card.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Phone } from '../../../shared/ddd/value-objects/phone.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Card extends AggregateRoot {
  private _id: ID
  private _name: Text | null
  private _phone: Phone | null
  private _idCard: IDCard | null
  private _idCardPhoto: Photo[] | null
  private _insurance: Photo[] | null
  private _emergency: Phone | null
  private _userId: ID

  constructor(props: {
    id: ID
    name: Text | null
    phone: Phone | null
    idCard: IDCard | null
    idCardPhoto: Photo[] | null
    insurance: Photo[] | null
    emergency: Phone | null
    userId: ID
  }) {
    super()
    this._id = props.id
    this._name = props.name
    this._phone = props.phone
    this._idCard = props.idCard
    this._idCardPhoto = props.idCardPhoto
    this._insurance = props.insurance
    this._emergency = props.emergency
    this._userId = props.userId
  }

  get id(): ID {
    return this._id
  }

  get name(): Text | null {
    return this._name
  }

  set name(name: Text | null) {
    this._name = name
  }

  get phone(): Phone | null {
    return this._phone
  }

  set phone(phone: Phone | null) {
    this._phone = phone
  }

  get idCard(): IDCard | null {
    return this._idCard
  }

  set idCard(idCard: IDCard | null) {
    this._idCard = idCard
  }

  get idCardPhoto(): Photo[] | null {
    return this._idCardPhoto
  }

  set idCardPhoto(idCardPhoto: Photo[] | null) {
    this._idCardPhoto = idCardPhoto
  }

  get insurance(): Photo[] | null {
    return this._insurance
  }

  set insurance(insurance: Photo[] | null) {
    this._insurance = insurance
  }

  get emergency(): Phone | null {
    return this._emergency
  }

  set emergency(emergency: Phone | null) {
    this._emergency = emergency
  }

  get userId(): ID {
    return this._userId
  }
}
