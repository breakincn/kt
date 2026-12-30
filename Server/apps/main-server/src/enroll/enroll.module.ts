import { ManageModule } from '../manage/manage.module'
import { ActivityService } from './application/service/activity.service'
import { ApplicationService } from './application/service/application.service'
import { CardService } from './application/service/card.service'
import { ActivityFactory } from './domain/factory/activity.factory'
import { ApplicationFactory } from './domain/factory/application.factory'
import { CardFactory } from './domain/factory/card.factory'
import { ActivityRepo } from './domain/port/activity.repo'
import { ApplicationRepo } from './domain/port/application.repo'
import { CardRepo } from './domain/port/card.repo'
import { ApplicationStateManageService } from './domain/service/application-state-manage.service'
import { BibNoService } from './domain/service/bib-number.service'
import { ChangeActivityService } from './domain/service/change-activity.service'
import { SubmitApplicationService } from './domain/service/submit-application.service'
import { ActivityRepoImpl } from './infrastructure/adapter/database/repo/activity.repo.impl'
import { ApplicationRepoImpl } from './infrastructure/adapter/database/repo/application.repo.impl'
import { CardRepoImpl } from './infrastructure/adapter/database/repo/card.repo.impl'
import { ActivityController } from './presentation/controller/activity.controller'
import { ApplicationController } from './presentation/controller/application.controller'
import { CardController } from './presentation/controller/card.controller'
import { Module } from '@nestjs/common'

export const QueryHandlers = []
export const CommandHandlers = []
const services = [ActivityService, ApplicationService, CardService]
const factories = [ActivityFactory, ApplicationFactory, CardFactory]
const domainServices = [ApplicationStateManageService, SubmitApplicationService, ChangeActivityService, BibNoService]
const repos = [
  { provide: CardRepo, useClass: CardRepoImpl },
  { provide: ActivityRepo, useClass: ActivityRepoImpl },
  { provide: ApplicationRepo, useClass: ApplicationRepoImpl }
]

@Module({
  imports: [ManageModule],
  providers: [...QueryHandlers, ...CommandHandlers, ...services, ...factories, ...domainServices, ...repos],
  controllers: [ApplicationController, ActivityController, CardController],
  exports: []
})
export class EnrollModule {}
