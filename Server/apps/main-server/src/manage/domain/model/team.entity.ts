import { Country } from '../../../shared/ddd/value-objects/country.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { Invite } from './invite.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Team extends AggregateRoot {
  private _id: ID
  private _name: Text
  private _description: Text
  private _logo: Photo
  private _clubName: Text | null
  private _invite: Invite | null
  private _userId: ID | null
  private _country: Country | null

  constructor(props: {
    id: ID
    name: Text
    description: Text
    logo: Photo
    clubName: Text | null
    country: Country | null
    invite: Invite | null
    userId: ID | null
  }) {
    super()
    this._id = props.id
    this._name = props.name
    this._description = props.description
    this._clubName = props.clubName
    this._country = props.country
    this._logo = props.logo
    this._invite = props.invite
    this._userId = props.userId
  }

  get id(): ID {
    return this._id
  }

  get name() {
    return this._name
  }

  get description(): Text {
    return this._description
  }

  get club(): Text | null {
    return this._clubName
  }

  get country(): Country | null {
    return this._country
  }

  get logo(): Photo {
    return this._logo
  }

  get invite(): Invite | null {
    return this._invite
  }

  get userId(): ID | null {
    return this._userId
  }

  public makeInviteActive() {
    if (!this._invite || this._invite.isExpired()) {
      this._invite = Invite.generateNew()
    }
  }

  public changeNameTo(name: string) {
    this._name = new Text(name)
  }

  public changeDescriptionTo(description: string) {
    this._description = new Text(description)
  }

  public changeClubNameTo(clubName: string | null) {
    this._clubName = clubName ? new Text(clubName) : null
  }

  public changeLogoTo(logo: string) {
    this._logo = new Photo(logo)
  }
}
