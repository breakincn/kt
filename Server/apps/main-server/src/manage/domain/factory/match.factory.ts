import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import { DateTimeSpan } from '../../../shared/ddd/value-objects/date-time-span.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Location } from '../../../shared/ddd/value-objects/location.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { MatchStatusEnum } from '../../types/match-status.enum'
import { MatchStatus } from '../model/enum-type-vo/match-status.vo'
import { Match } from '../model/match.entity'
import { SeasonRepo } from '../port/season.repo'
import { Inject, Injectable } from '@nestjs/common'

class MatchBuilder extends Factory<Match> {
  constructor(match: Match, validators: BusinessValidator[] = []) {
    super(match, validators)
  }
}

@Injectable()
export class MatchFactory {
  constructor(@Inject(SeasonRepo) private readonly seasonRepo: SeasonRepo) {}

  public static create(props: {
    id: string | null
    name: string
    visualUrlOrPath: string | null
    competitionStartFrom: Date
    competitionEndAt: Date
    status: MatchStatusEnum
    location: { coordinate: { latitude: number; longitude: number } | null; address: string } | null
    seasonId: string | null
    tenantId: string
  }) {
    const newMatch = new Match({
      id: props.id ? new ID(props.id) : ID.generate(),
      name: new Text(props.name),
      visual: props.visualUrlOrPath ? new Photo(props.visualUrlOrPath) : null,
      competitionDate: new DateTimeSpan(props.competitionStartFrom, props.competitionEndAt),
      status: new MatchStatus(props.status),
      location: props.location
        ? new Location(props.location.coordinate ? props.location.coordinate : null, props.location.address)
        : null,
      seasonId: props.seasonId ? new ID(props.seasonId) : null,
      tenantId: new ID(props.tenantId)
    })
    return newMatch
  }

  public async createSubordinateMatch(
    tenantId: string,
    seasonId: string,
    props: {
      name: string
      visualUrlOrPath: string | null
      competitionStartFrom: Date
      competitionEndAt: Date
      location: {
        coordinate: { latitude: number; longitude: number } | null
        address: string
      } | null
    }
  ) {
    const season = await this.seasonRepo.getSeasonByIdAndTenantId(seasonId, tenantId)
    if (!season) throw new NoPermissionToAccessResourceException()
    const newMatch = MatchFactory.create({
      id: null,
      name: props.name,
      status: MatchStatusEnum.NEW,
      visualUrlOrPath: props.visualUrlOrPath,
      competitionStartFrom: props.competitionStartFrom,
      competitionEndAt: props.competitionEndAt,
      location: props.location,
      seasonId,
      tenantId
    })
    return await new MatchBuilder(newMatch).build()
  }

  public async createIndependentMatch(
    tenantId: string,
    props: {
      name: string
      visualUrlOrPath: string | null
      competitionStartFrom: Date
      competitionEndAt: Date
      location: {
        coordinate: { latitude: number; longitude: number } | null
        address: string
      } | null
    }
  ) {
    const newMatch = MatchFactory.create({
      id: null,
      name: props.name,
      status: MatchStatusEnum.NEW,
      visualUrlOrPath: props.visualUrlOrPath,
      competitionStartFrom: props.competitionStartFrom,
      competitionEndAt: props.competitionEndAt,
      location: props.location,
      seasonId: null,
      tenantId
    })
    return await new MatchBuilder(newMatch).build()
  }
}
