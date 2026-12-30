import { Country } from '../../../shared/ddd/value-objects/country.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Athlete extends AggregateRoot {
  private _id: ID
  private _nickname: Text | null
  private _clubName: Text | null
  private _country: Country | null
  private _artPhoto: Photo | null
  private _userId: ID | null

  constructor(props: {
    id: ID
    nickname: Text | null
    clubName: Text | null
    country: Country | null
    artPhoto: Photo | null
    userId: ID | null
  }) {
    super()
    this._id = props.id
    this._nickname = props.nickname
    this._clubName = props.clubName
    this._country = props.country
    this._artPhoto = props.artPhoto
    this._userId = props.userId
  }

  get id(): ID {
    return this._id
  }

  get nickname() {
    return this._nickname
  }

  get clubName() {
    return this._clubName
  }

  get country(): Country | null {
    return this._country
  }

  get artPhoto(): Photo | null {
    return this._artPhoto
  }

  get userId(): ID | null {
    return this._userId
  }

  changeNicknameTo(nickname: string | null) {
    this._nickname = nickname ? new Text(nickname) : null
  }

  changeClubNameTo(name: string | null) {
    this._clubName = name ? new Text(name) : null
  }

  changeCountryTo(country: string | null) {
    this._country = country ? new Country(country) : null
  }

  changeArtPhotoTo(artPhoto: string | null) {
    this._artPhoto = artPhoto ? new Photo(artPhoto) : null
  }
}
