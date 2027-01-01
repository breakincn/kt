import { Paginate } from '../shared/paginate/paginate'
import { ActivityQueryService } from './activity-query/activity-query.service'
import { ApplicationQueryService } from './application-query/application-query.service'
import { ArenaSchemaQueryService } from './arena-schema-query/arena-schema-query.service'
import { AthleteQueryService } from './athlete-query/athlete-query.service'
import { CardQueryService } from './card-query/card-query.service'
import { EventQueryService } from './event-query/event-query.service'
import { FormatQueryService } from './format-query/format-query.service'
import { GradeSchemaQueryService } from './grade-schema-query/grade-schema-query.service'
import { MatchQueryService } from './match-query/match-query.service'
import { MomentQueryService } from './moment-query/moment-query.service'
import { OfficialQueryService } from './official-query/official-query.service'
import { ParticipantQueryService } from './participant-query/participant-query.service'
import { SeasonQueryService } from './season-query/season-query.service'
import { TeamQueryService } from './team-query/team-query.service'
import { TenantQueryService } from './tenant-query/tenant-query.service'
import { Injectable } from '@nestjs/common'

@Injectable()
export class QueryService {
  constructor(
    private readonly tenantQueryService: TenantQueryService,
    private readonly seasonQueryService: SeasonQueryService,
    private readonly matchQueryService: MatchQueryService,
    private readonly momentQueryService: MomentQueryService,
    private readonly eventQueryService: EventQueryService,
    private readonly officialQueryService: OfficialQueryService,
    private readonly athleteQueryService: AthleteQueryService,
    private readonly cardQueryService: CardQueryService,
    private readonly activityQueryService: ActivityQueryService,
    private readonly teamQueryService: TeamQueryService,
    private readonly applicationQueryService: ApplicationQueryService,
    private readonly gradeSchemaQueryService: GradeSchemaQueryService,
    private readonly formatQueryService: FormatQueryService,
    private readonly arenaSchemaQueryService: ArenaSchemaQueryService,
    private readonly participantQueryService: ParticipantQueryService
  ) {}

  async getTenants(queryObject: { nameLike?: string; phoneLike?: string }, paginate: Paginate) {
    return this.tenantQueryService.getTenants(queryObject, paginate)
  }

  async getSeasons(queryObject: { nameLike?: string; tenantId?: string }, paginate: Paginate) {
    return this.seasonQueryService.getSeasons(queryObject, paginate)
  }

  async getSeasonById(seasonId: string) {
    return this.seasonQueryService.getSeasonById(seasonId)
  }

  async getIntroductionOfSeason(seasonId: string) {
    return this.seasonQueryService.getSeasonIntroduction(seasonId)
  }

  async getIntroductionOfMatch(matchId: string) {
    return this.matchQueryService.getMatchIntroduction(matchId)
  }

  async getIntroductionOfOfficial(officialId: string) {
    return this.officialQueryService.getOfficialIntroduction(officialId)
  }

  async getMatches(
    queryObject: {
      tenantId?: string
      seasonId?: string
      nameLike?: string
      startFrom?: Date
      endAt?: Date
    },
    paginate: Paginate
  ) {
    return this.matchQueryService.getMatches(queryObject, paginate)
  }

  async getMatchById(matchId: string) {
    return this.matchQueryService.getMatchById(matchId)
  }

  async getMomentsOfMatch(matchId: string, paginate: Paginate) {
    return this.momentQueryService.getMomentsOfMatch(matchId, paginate)
  }

  async getMomentsOfSeason(seasonId: string, paginate: Paginate) {
    return this.momentQueryService.getMomentsOfSeason(seasonId, paginate)
  }

  async getEventsOfMatch(matchId: string) {
    return this.eventQueryService.getEventsOfMatch(matchId)
  }

  async getEvent(eventId: string) {
    return this.eventQueryService.getEvent(eventId)
  }

  async getOfficialsOfMatch(matchId: string) {
    return this.officialQueryService.getOfficialsOfMatch(matchId)
  }

  async getAthleteByUserId(userId: string) {
    return this.athleteQueryService.getAthleteByUserId(userId)
  }

  async getCardOfUser(userId: string) {
    return await this.cardQueryService.getCardOfUser(userId)
  }

  async getActivityById(activityId: string) {
    return await this.activityQueryService.getActivityById(activityId)
  }

  async getActivitiesByMatchId(matchId: string) {
    return await this.activityQueryService.getActivitiesThroughMatchId(matchId)
  }

  async getOwnedTeamsOfUser(userId: string) {
    return await this.teamQueryService.getOwnedTeamsByUserId(userId)
  }

  async getJoinedTeamsOfUser(userId: string) {
    return await this.teamQueryService.getJoinedTeamsByUserId(userId)
  }

  async getTeam(teamId: string) {
    return await this.teamQueryService.getTeam(teamId)
  }

  async getApplicationsSubmitByUser(userId: string) {
    return await this.applicationQueryService.getApplicationsSubmitByUser(userId)
  }

  async getApplicationsHasUser(userId: string) {
    return await this.applicationQueryService.getApplicationsHasUser(userId)
  }

  async getApplicationsByActivityId(activityId: string, tenantId: string) {
    return await this.applicationQueryService.getApplicationsByActivityId(activityId, tenantId)
  }

  async getApplicationById(applicationId: string, tenantId: string) {
    return await this.applicationQueryService.getApplicationById(applicationId, tenantId)
  }

  async getGradeSchemaList(tenantId: string) {
    return await this.gradeSchemaQueryService.getGradeSchemaList(tenantId)
  }

  async getFormatByEventId(eventId: string) {
    return await this.formatQueryService.getFormatByEventId(eventId)
  }

  async getArenaSchemasByMatchId(matchId: string) {
    return await this.arenaSchemaQueryService.getArenaSchemasByMatchId(matchId)
  }

  async getParticipantsByEventId(eventId: string) {
    return await this.participantQueryService.getParticipantsByEventId(eventId)
  }

  async getParticipantById(participantId: string) {
    return await this.participantQueryService.getParticipantById(participantId)
  }
}
