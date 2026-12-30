import { ActivityQueryRepo } from './activity-query/activity-query.repo'
import { ActivityQueryRepoImpl } from './activity-query/activity-query.repo.impl'
import { ActivityQueryService } from './activity-query/activity-query.service'
import { ApplicationQueryRepo } from './application-query/application-query.repo'
import { ApplicationQueryRepoImpl } from './application-query/application-query.repo.impl'
import { ApplicationQueryService } from './application-query/application-query.service'
import { ArenaSchemaQueryRepo } from './arena-schema-query/arena-schema-query.repo'
import { ArenaSchemaQueryRepoImpl } from './arena-schema-query/arena-schema-query.repo.impl'
import { ArenaSchemaQueryService } from './arena-schema-query/arena-schema-query.service'
import { AthleteQueryRepo } from './athlete-query/athlete-query.repo'
import { AthleteQueryRepoImpl } from './athlete-query/athlete-query.repo.impl'
import { AthleteQueryService } from './athlete-query/athlete-query.service'
import { CardQueryRepo } from './card-query/card-query.repo'
import { CardQueryRepoImpl } from './card-query/card-query.repo.impl'
import { CardQueryService } from './card-query/card-query.service'
import { EventQueryRepo } from './event-query/event-query.repo'
import { EventQueryRepoImpl } from './event-query/event-query.repo.impl'
import { EventQueryService } from './event-query/event-query.service'
import { FormatQueryRepo } from './format-query/format-query.repo'
import { FormatQueryRepoImpl } from './format-query/format-query.repo.impl'
import { FormatQueryService } from './format-query/format-query.service'
import { GradeSchemaQueryRepo } from './grade-schema-query/grade-schema-query.repo'
import { GradeSchemaQueryRepoImpl } from './grade-schema-query/grade-schema-query.repo.impl'
import { GradeSchemaQueryService } from './grade-schema-query/grade-schema-query.service'
import { IntroductionQueryRepo } from './introduction-query/introduction-query.repo'
import { IntroductionQueryRepoImpl } from './introduction-query/introduction-query.repo.impl'
import { MatchQueryRepo } from './match-query/match-query.repo'
import { MatchQueryRepoImpl } from './match-query/match-query.repo.impl'
import { MatchQueryService } from './match-query/match-query.service'
import { MomentQueryRepo } from './moment-query/moment-query.repo'
import { MomentQueryRepoImpl } from './moment-query/moment-query.repo.impl'
import { MomentQueryService } from './moment-query/moment-query.service'
import { OfficialQueryRepo } from './official-query/official-query.repo'
import { OfficialQueryRepoImpl } from './official-query/official-query.repo.impl'
import { OfficialQueryService } from './official-query/official-query.service'
import { ParticipantQueryRepo } from './participant-query/participant-query.repo'
import { ParticipantQueryRepoImpl } from './participant-query/participant-query.repo.impl'
import { ParticipantQueryService } from './participant-query/participant-query.service'
import { QueryService } from './query.service'
import { SeasonQueryRepo } from './season-query/season-query.repo'
import { SeasonQueryRepoImpl } from './season-query/season-query.repo.impl'
import { SeasonQueryService } from './season-query/season-query.service'
import { TeamQueryRepo } from './team-query/team-query.repo'
import { TeamQueryRepoImpl } from './team-query/team-query.repo.impl'
import { TeamQueryService } from './team-query/team-query.service'
import { TenantQueryRepo } from './tenant-query/tenant-query.repo'
import { TenantQueryRepoImpl } from './tenant-query/tenant-query.repo.impl'
import { TenantQueryService } from './tenant-query/tenant-query.service'
import { Global, Module } from '@nestjs/common'

export const QueryHandlers = []
export const CommandHandlers = []
const services = [
  QueryService,
  TenantQueryService,
  SeasonQueryService,
  MatchQueryService,
  MomentQueryService,
  EventQueryService,
  OfficialQueryService,
  AthleteQueryService,
  CardQueryService,
  ActivityQueryService,
  TeamQueryService,
  ApplicationQueryService,
  GradeSchemaQueryService,
  FormatQueryService,
  ArenaSchemaQueryService,
  ParticipantQueryService
]
const repos = [
  { provide: TenantQueryRepo, useClass: TenantQueryRepoImpl },
  { provide: SeasonQueryRepo, useClass: SeasonQueryRepoImpl },
  { provide: MatchQueryRepo, useClass: MatchQueryRepoImpl },
  { provide: IntroductionQueryRepo, useClass: IntroductionQueryRepoImpl },
  { provide: MomentQueryRepo, useClass: MomentQueryRepoImpl },
  { provide: EventQueryRepo, useClass: EventQueryRepoImpl },
  { provide: OfficialQueryRepo, useClass: OfficialQueryRepoImpl },
  { provide: AthleteQueryRepo, useClass: AthleteQueryRepoImpl },
  { provide: CardQueryRepo, useClass: CardQueryRepoImpl },
  { provide: ActivityQueryRepo, useClass: ActivityQueryRepoImpl },
  { provide: TeamQueryRepo, useClass: TeamQueryRepoImpl },
  { provide: ApplicationQueryRepo, useClass: ApplicationQueryRepoImpl },
  { provide: GradeSchemaQueryRepo, useClass: GradeSchemaQueryRepoImpl },
  { provide: FormatQueryRepo, useClass: FormatQueryRepoImpl },
  { provide: ArenaSchemaQueryRepo, useClass: ArenaSchemaQueryRepoImpl },
  { provide: ParticipantQueryRepo, useClass: ParticipantQueryRepoImpl }
]

@Global()
@Module({
  imports: [],
  providers: [...QueryHandlers, ...CommandHandlers, ...services, ...repos],
  exports: [QueryService]
})
export class QueryModule {}
