import { DateTimeSpan } from '../../../shared/ddd/value-objects/date-time-span.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class Season extends AggregateRoot {
  private readonly _id: ID
  private _name: Text
  private _tenantId: ID
  private _logo: Photo | null
  private _visual: Photo | null
  private _seasonDate: DateTimeSpan | null

  constructor(props: {
    id: ID
    name: Text
    tenantId: ID
    logo: Photo | null
    visual: Photo | null
    seasonDate: DateTimeSpan | null
  }) {
    super()
    this._id = props.id
    this._name = props.name
    this._logo = props.logo
    this._visual = props.visual
    this._tenantId = props.tenantId
    this._seasonDate = props.seasonDate
  }

  get id() {
    return this._id
  }

  get name() {
    return this._name
  }

  set name(name: Text) {
    this._name = name
  }

  get tenantId() {
    return this._tenantId
  }

  get logo() {
    return this._logo
  }

  set logo(logo: Photo | null) {
    this._logo = logo
  }

  get visual() {
    return this._visual
  }

  set visual(visual: Photo | null) {
    this._visual = visual
  }

  get seasonDate() {
    return this._seasonDate
  }

  set seasonDate(seasonDate: DateTimeSpan | null) {
    this._seasonDate = seasonDate
  }
}
