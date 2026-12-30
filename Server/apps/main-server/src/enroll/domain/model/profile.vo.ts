import { ValueObject } from '../../../shared/ddd/value-object'
import { IDCard } from '../../../shared/ddd/value-objects/id-card.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Phone } from '../../../shared/ddd/value-objects/phone.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'

export class Profile extends ValueObject {
  private _athleteId: ID
  private _name: Text
  private _phone: Phone
  private _idCard: IDCard | null
  private _emergency: Phone | null
  private _idCardPhoto: Photo[] | null
  private _insurance: Photo[] | null

  constructor(props: {
    athleteId: string
    name: string
    phone: string
    idCard: string | null
    emergency: string | null
    idCardPhoto: string[] | null
    insurance: string[] | null
  }) {
    super()
    this._athleteId = new ID(props.athleteId)
    this._name = new Text(props.name)
    this._phone = new Phone(props.phone)
    this._idCard = props.idCard ? new IDCard(props.idCard) : null
    this._emergency = props.emergency ? new Phone(props.emergency) : null
    this._idCardPhoto = props.idCardPhoto ? props.idCardPhoto.map((url) => new Photo(url)) : null
    this._insurance = props.insurance ? props.insurance.map((url) => new Photo(url)) : null
  }

  get athleteId(): ID {
    return this._athleteId
  }

  get name(): Text {
    return this._name
  }

  get phone(): Phone {
    return this._phone
  }

  get idCard(): IDCard | null {
    return this._idCard
  }

  get emergency(): Phone | null {
    return this._emergency
  }

  get idCardPhoto(): Photo[] | null {
    return this._idCardPhoto
  }

  get insurance(): Photo[] | null {
    return this._insurance
  }
}
