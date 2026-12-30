import { ValueObject } from '../value-object'
import { Text } from './text.vo'

class Coordinate extends ValueObject {
  private _latitude: number
  private _longitude: number

  constructor(latitude: number, longitude: number) {
    super()
    this._latitude = latitude
    this._longitude = longitude
  }

  get latitude(): number {
    return this._latitude
  }

  get longitude(): number {
    return this._longitude
  }
}

export class Location extends ValueObject {
  private _coordinate: Coordinate | null
  private _address: Text

  constructor(coordinate: { latitude: number; longitude: number } | null, address: string) {
    super()
    this._coordinate = coordinate ? new Coordinate(coordinate.latitude, coordinate.longitude) : null
    this._address = new Text(address)
  }

  get coordinate(): Coordinate | null {
    return this._coordinate
  }

  get address(): Text {
    return this._address
  }
}
