import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import { DateTimeSpan } from '../../../shared/ddd/value-objects/date-time-span.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { Season } from '../model/season.entity'
import { Injectable } from '@nestjs/common'

class SeasonBuilder extends Factory<Season> {
  constructor(season: Season, validators: BusinessValidator[] = []) {
    super(season, validators)
  }
}

@Injectable()
export class SeasonFactory {
  constructor() {}

  static create(props: {
    id: string | null
    name: string
    logoUrlOrPath: string | null
    visualUrlOrPath: string | null
    startFrom: Date | null
    endAt: Date | null
    tenantId: string
  }) {
    const newSeason = new Season({
      id: props.id ? new ID(props.id) : ID.generate(),
      name: new Text(props.name),
      logo: props.logoUrlOrPath ? new Photo(props.logoUrlOrPath) : null,
      visual: props.visualUrlOrPath ? new Photo(props.visualUrlOrPath) : null,
      seasonDate: props.startFrom && props.endAt ? new DateTimeSpan(props.startFrom, props.endAt) : null,
      tenantId: new ID(props.tenantId)
    })
    return newSeason
  }

  public async createSeason(
    tenantId: string,
    props: { name: string; logoUrl: string | null; visualUrl: string | null; startFrom: Date; endAt: Date }
  ) {
    const newSeason = SeasonFactory.create({
      id: null,
      name: props.name,
      logoUrlOrPath: props.logoUrl ?? null,
      visualUrlOrPath: props.visualUrl ?? null,
      startFrom: props.startFrom,
      endAt: props.endAt,
      tenantId
    })
    return await new SeasonBuilder(newSeason).build()
  }
}
