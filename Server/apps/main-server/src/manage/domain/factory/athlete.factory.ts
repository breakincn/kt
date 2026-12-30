import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import { Country } from '../../../shared/ddd/value-objects/country.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { Athlete } from '../model/athlete.entity'
import { Injectable } from '@nestjs/common'

class AthleteBuilder extends Factory<Athlete> {
  constructor(entity: Athlete, validators: BusinessValidator[] = []) {
    super(entity, validators)
  }
}

@Injectable()
export class AthleteFactory {
  static create(props: {
    id: string | null
    nickname: string | null
    clubName: string | null
    country: string | null
    artPhotoUrlOrPath: string | null
    userId: string | null
  }) {
    const newAthlete = new Athlete({
      id: props.id ? new ID(props.id) : ID.generate(),
      nickname: props.nickname ? new Text(props.nickname) : null,
      clubName: props.clubName ? new Text(props.clubName) : null,
      country: props.country ? new Country(props.country) : null,
      artPhoto: props.artPhotoUrlOrPath ? new Photo(props.artPhotoUrlOrPath) : null,
      userId: props.userId ? new ID(props.userId) : null
    })
    return newAthlete
  }

  public async create(props: {
    nickname: string | null
    clubName: string | null
    country: string | null
    artPhotoUrlOrPath: string | null
    userId: string | null
  }) {
    const newAthlete = AthleteFactory.create({
      id: null,
      ...props
    })
    return new AthleteBuilder(newAthlete).build()
  }
}
