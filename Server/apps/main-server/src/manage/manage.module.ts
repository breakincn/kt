import { UserModule } from '../user/user.module'
import { AthleteService } from './application/service/athlete.service'
import { EventService } from './application/service/event.service'
import { MatchService } from './application/service/match.service'
import { MomentService } from './application/service/moment.service'
import { OfficialService } from './application/service/official.service'
import { SeasonService } from './application/service/season.service'
import { TeamService } from './application/service/team.service'
import { AthleteFactory } from './domain/factory/athlete.factory'
import { EventFactory } from './domain/factory/event.factory'
import { IntroductionFactory } from './domain/factory/introduction.factory'
import { MatchFactory } from './domain/factory/match.factory'
import { MomentFactory } from './domain/factory/moment.factory'
import { OfficialFactory } from './domain/factory/official.factory'
import { SeasonFactory } from './domain/factory/season.factory'
import { TeamMemberFactory } from './domain/factory/team-member.factory'
import { TeamFactory } from './domain/factory/team.factory'
import { AthleteRepo } from './domain/port/athlete.repo'
import { EventRepo } from './domain/port/event.repo'
import { IntroductionRepo } from './domain/port/introduction.repo'
import { MatchRepo } from './domain/port/match.repo'
import { MomentRepo } from './domain/port/moment.repo'
import { OfficialRepo } from './domain/port/official.repo'
import { SeasonRepo } from './domain/port/season.repo'
import { TeamMemberRepo } from './domain/port/team-member.repo'
import { TeamRepo } from './domain/port/team.repo'
import { BibNoGenService } from './domain/service/bib-no-gen.service'
import { JoinTeamService } from './domain/service/join-team.service'
import { QuitTeamService } from './domain/service/quit-team.service'
import { RemoveMemberService } from './domain/service/remove-member.service'
import { AthleteRepoImpl } from './infrastructure/adapter/database/repo/athlete.repo.impl'
import { EventRepoImpl } from './infrastructure/adapter/database/repo/event.repo.impl'
import { IntroductionRepoImpl } from './infrastructure/adapter/database/repo/introduction.repo.impl'
import { MatchRepoImpl } from './infrastructure/adapter/database/repo/match.repo.impl'
import { MomentRepoImpl } from './infrastructure/adapter/database/repo/moment.repo.impl'
import { OfficialRepoImpl } from './infrastructure/adapter/database/repo/official.repo.impl'
import { SeasonRepoImpl } from './infrastructure/adapter/database/repo/season.repo.impl'
import { TeamMemberRepoImpl } from './infrastructure/adapter/database/repo/team-member.repo.impl'
import { TeamRepoImpl } from './infrastructure/adapter/database/repo/team.repo.impl'
import { AthleteController } from './presentation/controller/athlete.controller'
import { EventController } from './presentation/controller/event.controller'
import { MatchController } from './presentation/controller/match.controller'
import { MomentController } from './presentation/controller/moment.controller'
import { OfficialController } from './presentation/controller/official.controller'
import { SeasonController } from './presentation/controller/season.controller'
import { TeamController } from './presentation/controller/team.controller'
import { PlayerCreatedEventHandler } from './presentation/event-handler/player-created.event.handler'
import { Module } from '@nestjs/common'
import { CqrsModule } from '@nestjs/cqrs'

// const QueryHandlers = []
// const CommandHandlers = []
const eventHandlers = [PlayerCreatedEventHandler]
const services = [
  SeasonService,
  MatchService,
  MomentService,
  EventService,
  AthleteService,
  OfficialService,
  TeamService
]
const factories = [
  SeasonFactory,
  MatchFactory,
  MomentFactory,
  IntroductionFactory,
  EventFactory,
  AthleteFactory,
  OfficialFactory,
  TeamFactory,
  TeamMemberFactory
]

const domainServices = [BibNoGenService, JoinTeamService, QuitTeamService, RemoveMemberService]

// const domainServices = []
const repos = [
  { provide: SeasonRepo, useClass: SeasonRepoImpl },
  { provide: MatchRepo, useClass: MatchRepoImpl },
  { provide: MomentRepo, useClass: MomentRepoImpl },
  { provide: EventRepo, useClass: EventRepoImpl },
  { provide: IntroductionRepo, useClass: IntroductionRepoImpl },
  { provide: AthleteRepo, useClass: AthleteRepoImpl },
  { provide: OfficialRepo, useClass: OfficialRepoImpl },
  { provide: TeamRepo, useClass: TeamRepoImpl },
  { provide: TeamMemberRepo, useClass: TeamMemberRepoImpl }
]

@Module({
  imports: [CqrsModule, UserModule],
  providers: [...eventHandlers, ...services, ...repos, ...factories, ...domainServices],
  controllers: [
    SeasonController,
    MatchController,
    MomentController,
    EventController,
    AthleteController,
    OfficialController,
    TeamController
  ],
  exports: [...repos, BibNoGenService]
})
export class ManageModule {}
