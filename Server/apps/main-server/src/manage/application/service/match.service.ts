import { DateTimeSpan } from '../../../shared/ddd/value-objects/date-time-span.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Location } from '../../../shared/ddd/value-objects/location.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { MatchNoFoundException, NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { MatchCreatedEvent } from '../../domain/event/match-created.event'
import { IntroductionFactory } from '../../domain/factory/introduction.factory'
import { MatchFactory } from '../../domain/factory/match.factory'
import { IntroductionRepo } from '../../domain/port/introduction.repo'
import { MatchRepo } from '../../domain/port/match.repo'
import { IntroductionTypeEnum } from '../../types/introduction-type.enum'
import { Inject, Injectable } from '@nestjs/common'
import { EventPublisher } from '@nestjs/cqrs'

@Injectable()
export class MatchService {
  constructor(
    @Inject(MatchRepo) private readonly matchRepo: MatchRepo,
    @Inject(IntroductionRepo) private readonly introductionRepo: IntroductionRepo,
    private readonly introductionFactory: IntroductionFactory,
    private readonly matchFactory: MatchFactory,
    private publisher: EventPublisher
  ) {}

  public async createIndependentMatch(
    tenantId: string,
    props: {
      name: string
      visual: string | null
      competitionStartFrom: Date
      competitionEndAt: Date
      location: {
        coordinate: { latitude: number; longitude: number } | null
        address: string
      } | null
    }
  ) {
    const newMatch = await this.matchFactory.createIndependentMatch(tenantId, {
      name: props.name,
      visualUrlOrPath: props.visual,
      competitionStartFrom: props.competitionStartFrom,
      competitionEndAt: props.competitionEndAt,
      location: props.location
    })
    await this.matchRepo.save(newMatch)
    newMatch.apply(new MatchCreatedEvent(newMatch.id.value))
    this.publisher.mergeObjectContext(newMatch).commit()
  }

  public async createSubordinateMatch(
    tenantId: string,
    seasonId: string,
    props: {
      name: string
      visual: string | null
      competitionStartFrom: Date
      competitionEndAt: Date
      location: {
        coordinate: { latitude: number; longitude: number } | null
        address: string
      } | null
    }
  ) {
    const newMatch = await this.matchFactory.createSubordinateMatch(tenantId, seasonId, {
      name: props.name,
      visualUrlOrPath: props.visual,
      competitionStartFrom: props.competitionStartFrom,
      competitionEndAt: props.competitionEndAt,
      location: props.location
    })
    await this.matchRepo.save(newMatch)
    newMatch.apply(new MatchCreatedEvent(newMatch.id.value))
    this.publisher.mergeObjectContext(newMatch).commit()
  }

  public async changeIntroduction(tenantId: string, matchId: string, content: string) {
    const matchOfTenant = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!matchOfTenant) throw new NoPermissionToAccessResourceException()
    let myIntroduction = await this.introductionRepo.getMatchIntroductionByOwnerId(matchOfTenant.id.value)
    if (!myIntroduction) {
      myIntroduction = await this.introductionFactory.create({
        content: content ?? '',
        ownerId: matchOfTenant.id.value,
        type: IntroductionTypeEnum.MATCH
      })
    }
    myIntroduction.changeContent(content)
    await this.introductionRepo.save(myIntroduction)
  }

  public async updateMatch(
    tenantId: string,
    matchId: string,
    props: {
      name: string
      visual: string | null
      competitionStartFrom: Date
      competitionEndAt: Date
      location: {
        coordinate: { latitude: number; longitude: number } | null
        address: string
      } | null
      seasonId: string | null
    }
  ) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new MatchNoFoundException()
    if (match.isFinished()) throw new Error('Cannot change finished match.')
    match.seasonId = props.seasonId ? new ID(props.seasonId) : null
    match.name = new Text(props.name)
    match.visual = props.visual ? new Photo(props.visual) : null
    match.location = props.location ? new Location(props.location.coordinate, props.location.address) : null
    match.competitionDate = new DateTimeSpan(props.competitionStartFrom, props.competitionEndAt)
    await this.matchRepo.save(match)
  }

  public async changeCompetitionDate(tenantId: string, matchId: string, date: { startFrom: Date; endAt: Date }) {
    const matchOfTenant = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!matchOfTenant) throw new NoPermissionToAccessResourceException()
    matchOfTenant.changeCompetitionDateTo(date.startFrom, date.endAt)
    await this.matchRepo.save(matchOfTenant)
  }

  public async deleteMatch(tenantId: string, matchId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new MatchNoFoundException()
    await this.matchRepo.delete(match)
  }
}
