import { OfficiatingAdvancementService } from './application/officiating-advancement.service'
import { OfficiatingCorrectionService } from './application/officiating-correction.service'
import { OfficiatingPreflightService } from './application/officiating-preflight.service'
import { OfficiatingPublicationService } from './application/officiating-publication.service'
import { OfficiatingRankingService } from './application/officiating-ranking.service'
import { OfficiatingReviewService } from './application/officiating-review.service'
import { OfficiatingRuleService } from './application/officiating-rule.service'
import { OfficiatingTaskService } from './application/officiating-task.service'
import { OfficiatingStore } from './infrastructure/officiating.store'
import { OfficiatingAdminController } from './presentation/controller/officiating-admin.controller'
import { OfficiatingJudgeController } from './presentation/controller/officiating-judge.controller'
import { OfficiatingReviewController } from './presentation/controller/officiating-review.controller'
import { Module } from '@nestjs/common'

@Module({
  controllers: [OfficiatingAdminController, OfficiatingJudgeController, OfficiatingReviewController],
  providers: [
    OfficiatingStore,
    OfficiatingPreflightService,
    OfficiatingPublicationService,
    OfficiatingTaskService,
    OfficiatingReviewService,
    OfficiatingRankingService,
    OfficiatingRuleService,
    OfficiatingCorrectionService,
    OfficiatingAdvancementService
  ]
})
export class OfficiatingModule {}
