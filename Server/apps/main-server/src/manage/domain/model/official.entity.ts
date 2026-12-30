import { Country } from '../../../shared/ddd/value-objects/country.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { OfficialFunctionType } from './enum-type-vo/official-function-type.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Official extends AggregateRoot {
  private _id: ID
  private _name: Text
  private _title: Text | null
  private _functionType: OfficialFunctionType
  private _country: Country
  private _avatar: Photo | null
  private _matchId: ID
  private _tenantId: ID
  private _userId: ID | null

  constructor(props: {
    id: ID
    name: Text
    title: Text | null
    functionType: OfficialFunctionType
    country: Country
    avatar: Photo | null
    matchId: ID
    tenantId: ID
    userId: ID | null
  }) {
    super()
    this._id = props.id
    this._name = props.name
    this._title = props.title
    this._functionType = props.functionType
    this._country = props.country
    this._avatar = props.avatar
    this._matchId = props.matchId
    this._tenantId = props.tenantId
    this._userId = props.userId
  }

  get id() {
    return this._id
  }

  get title() {
    return this._title
  }

  changeTitle(title: string | null) {
    this._title = title ? new Text(title) : null
  }

  get name() {
    return this._name
  }

  changeName(name: string) {
    this._name = new Text(name)
  }

  get functionType() {
    return this._functionType
  }

  get country() {
    return this._country
  }

  changeCountry(country: string) {
    this._country = new Country(country)
  }

  get avatar() {
    return this._avatar
  }

  changeAvatar(avatar: string | null) {
    this._avatar = avatar ? new Photo(avatar) : null
  }

  get matchId() {
    return this._matchId
  }

  get tenantId() {
    return this._tenantId
  }

  get userId() {
    return this._userId
  }
}
