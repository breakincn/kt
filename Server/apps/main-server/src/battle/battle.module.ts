import { ManageModule } from '../manage/manage.module'
import { ArenaSchemaService } from './application/service/arena-schema.service'
import { ArenaService } from './application/service/arena.service'
import { FormatService } from './application/service/format.service'
import { GradeSchemaService } from './application/service/grade-schema.service'
import { ParticipantService } from './application/service/participant.service'
import { MatchScheduleService } from './application/service/schedule.service'
import { ArenaSchemaFactory } from './domain/factory/arena-schema.factory'
import { BoardFactory } from './domain/factory/board.factory'
import { CypherFactory } from './domain/factory/cypher.factory'
import { FormatFactory } from './domain/factory/format.factory'
import { GradeSchemaFactory } from './domain/factory/grade-schema.factory'
import { ParticipantFactory } from './domain/factory/participant.factory'
import { PhaseSchemaFactory } from './domain/factory/phase-schema.factory'
import { PhaseFactory } from './domain/factory/phase.factory'
import { ScheduleFactory } from './domain/factory/schedule.factory'
import { UnitFactory } from './domain/factory/unit.factory'
import { ArenaSchemaRepo } from './domain/repo/arena-schema.repo'
import { ArenaRepo } from './domain/repo/arena.repo'
import { BattleRepo } from './domain/repo/battle.repo'
import { BoardRepo } from './domain/repo/board.repo'
import { CypherRepo } from './domain/repo/cypher.repo'
import { FormatRepo } from './domain/repo/format.repo'
import { GradeSchemaRepo } from './domain/repo/grade-schema.repo'
import { GroupRepo } from './domain/repo/group.repo'
import { ParticipantRepo } from './domain/repo/participant.repo'
import { PhaseRepo } from './domain/repo/phase.repo'
import { MatchScheduleRepo } from './domain/repo/schedule.repo'
import { ArenaManageService } from './domain/service/arena-manage.service'
import { FormatManageService } from './domain/service/format-manage.service'
import { MatchScheduleManageService } from './domain/service/match-schedule-manage.service'
import { PhaseManageService } from './domain/service/phase-manage.service'
import { ArenaSchemaRepoImpl } from './infrastructure/adapter/database/repo/arena-schema.repo.impl'
import { ArenaRepoImpl } from './infrastructure/adapter/database/repo/arena.repo.impl'
import { BattleRepoImpl } from './infrastructure/adapter/database/repo/battle.repo.impl'
import { BoardRepoImpl } from './infrastructure/adapter/database/repo/board.repo.impl'
import { CypherRepoImpl } from './infrastructure/adapter/database/repo/cypher.repo.impl'
import { FormatRepoImpl } from './infrastructure/adapter/database/repo/format.repo.impl'
import { GradeSchemaRepoImpl } from './infrastructure/adapter/database/repo/grade-schema.repo.impl'
import { GroupRepoImpl } from './infrastructure/adapter/database/repo/group.repo.impl'
import { MatchScheduleRepoImpl } from './infrastructure/adapter/database/repo/match-schedule.repo.impl'
import { ParticipantRepoImpl } from './infrastructure/adapter/database/repo/participant.repo.impl'
import { PhaseRepoImpl } from './infrastructure/adapter/database/repo/phase.repo.impl'
import { ArenaSchemaController } from './presentation/controller/arena-schema.controller'
import { BoardController } from './presentation/controller/board.controller'
import { FormatController } from './presentation/controller/format.controller'
import { GradeSchemaController } from './presentation/controller/grade-schema.controller'
import { ParticipantController } from './presentation/controller/participant.controller'
import { ScheduleController } from './presentation/controller/schedule.controller'
import { ApplicationCheckedInListener } from './presentation/event-handler/applications-checked-in.event.handler'
import { MatchCreatedEventHandler } from './presentation/event-handler/match-created.event.handler'
import { SocketEventHandler } from './presentation/event-handler/socket.event.handler'
import { Module } from '@nestjs/common'

const eventHandlers = [MatchCreatedEventHandler]
const eventListeners = [ApplicationCheckedInListener]
const applicationServices = [
  FormatService,
  GradeSchemaService,
  MatchScheduleService,
  ArenaSchemaService,
  ArenaService,
  ParticipantService
]
const factories = [
  FormatFactory,
  PhaseSchemaFactory,
  PhaseFactory,
  GradeSchemaFactory,
  ScheduleFactory,
  UnitFactory,
  CypherFactory,
  ArenaSchemaFactory,
  BoardFactory,
  ParticipantFactory
]
const domainServices = [FormatManageService, PhaseManageService, MatchScheduleManageService, ArenaManageService]
const repos = [
  { provide: ParticipantRepo, useClass: ParticipantRepoImpl },
  { provide: FormatRepo, useClass: FormatRepoImpl },
  { provide: PhaseRepo, useClass: PhaseRepoImpl },
  { provide: GradeSchemaRepo, useClass: GradeSchemaRepoImpl },
  { provide: BoardRepo, useClass: BoardRepoImpl },
  { provide: ArenaSchemaRepo, useClass: ArenaSchemaRepoImpl },
  { provide: GroupRepo, useClass: GroupRepoImpl },
  { provide: BattleRepo, useClass: BattleRepoImpl },
  { provide: ArenaRepo, useClass: ArenaRepoImpl },
  { provide: CypherRepo, useClass: CypherRepoImpl },
  { provide: MatchScheduleRepo, useClass: MatchScheduleRepoImpl }
]

@Module({
  providers: [...applicationServices, ...factories, ...domainServices, ...repos, ...eventHandlers, ...eventListeners],
  imports: [ManageModule],
  controllers: [
    SocketEventHandler,
    FormatController,
    GradeSchemaController,
    ScheduleController,
    ArenaSchemaController,
    BoardController,
    ParticipantController
  ],
  exports: [...repos]
})
export class BattleModule {}
