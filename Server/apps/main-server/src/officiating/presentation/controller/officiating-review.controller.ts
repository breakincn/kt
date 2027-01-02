import { BoardDisplayKindEnum } from '../../../battle/type/board-display-kind.enum'
import { ScreenNotifyService } from '../../../screen/application/service/screen-notify.service'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { OfficiatingCorrectionService } from '../../application/officiating-correction.service'
import { OfficiatingRankingService } from '../../application/officiating-ranking.service'
import { OfficiatingReviewService } from '../../application/officiating-review.service'
import { TieDecision } from '../../domain/scoring-engine'
import { Body, Controller, Get, Param, Post, Query, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

interface TieDecisionBody {
  tieDecisions?: { orderedBreakerIds?: unknown }[]
}

@ApiTags('officiating-review')
@ApiBearerAuth()
@RequireUserRoles(UserRoleTypeEnum.HEAD_JUDGE, UserRoleTypeEnum.CHAIR)
@Controller({ version: '1' })
export class OfficiatingReviewController {
  constructor(
    private readonly reviewService: OfficiatingReviewService,
    private readonly rankingService: OfficiatingRankingService,
    private readonly correctionService: OfficiatingCorrectionService,
    private readonly screenNotifyService: ScreenNotifyService
  ) {}

  private actor(req: ExpressRequest) {
    return { userId: req.session.userId, tenantId: req.session.tenantId }
  }

  private parseDecisions(body?: TieDecisionBody): TieDecision[] {
    if (!body || !Array.isArray(body.tieDecisions)) return []
    return body.tieDecisions
      .filter((item) => {
        return (
          item && Array.isArray(item.orderedBreakerIds) && item.orderedBreakerIds.every((id) => typeof id === 'string')
        )
      })
      .map((item) => ({ orderedBreakerIds: item.orderedBreakerIds as string[] }))
  }

  @ApiOperation({ summary: '裁判长复核队列' })
  @Get('/officiating/review/queue')
  queue(@Query('matchId') matchId: string | undefined, @Request() req: ExpressRequest) {
    return this.reviewService.getQueue(this.actor(req), matchId || undefined)
  }

  @ApiOperation({ summary: '场次复核详情' })
  @Get('/officiating/review/publications/:publicationId')
  detail(@Param('publicationId') publicationId: string, @Request() req: ExpressRequest) {
    return this.reviewService.getPublicationDetail(this.actor(req), publicationId)
  }

  @ApiOperation({ summary: '退回裁判评分卡' })
  @Post('/officiating/review/tasks/:taskId/return')
  async returnTask(@Param('taskId') taskId: string, @Body() body: { reason: string }, @Request() req: ExpressRequest) {
    const result = await this.reviewService.returnTask(this.actor(req), taskId, body?.reason)
    await this.screenNotifyService.notifyByTaskId(taskId, BoardDisplayKindEnum.LIVE_BATTLE)
    return result
  }

  @ApiOperation({ summary: '登记/恢复裁判缺席' })
  @Post('/officiating/review/tasks/:taskId/absence')
  async absence(
    @Param('taskId') taskId: string,
    @Body() body: { absent: boolean; reason?: string },
    @Request() req: ExpressRequest
  ) {
    const result = await this.reviewService.setAbsence(this.actor(req), taskId, body)
    await this.screenNotifyService.notifyByTaskId(taskId, BoardDisplayKindEnum.LIVE_BATTLE)
    return result
  }

  @ApiOperation({ summary: '确认场次结果' })
  @Post('/officiating/review/publications/:publicationId/confirm')
  async confirm(
    @Param('publicationId') publicationId: string,
    @Body() body: { tieDecision?: { winnerBreakerId: string | null; reason: string } },
    @Request() req: ExpressRequest
  ) {
    const result = await this.reviewService.confirmBattle(this.actor(req), publicationId, body || {})
    await this.screenNotifyService.notifyByPublicationId(publicationId, BoardDisplayKindEnum.SCORE_SHEET)
    return result
  }

  @ApiOperation({ summary: '锁定场次结果' })
  @Post('/officiating/review/publications/:publicationId/lock')
  async lock(@Param('publicationId') publicationId: string, @Request() req: ExpressRequest) {
    const result = await this.reviewService.lockBattle(this.actor(req), publicationId)
    await this.screenNotifyService.notifyByPublicationId(publicationId, BoardDisplayKindEnum.SCORE_SHEET)
    return result
  }

  @ApiOperation({ summary: '发起锁定后更正' })
  @Post('/officiating/review/publications/:publicationId/corrections')
  async requestCorrection(
    @Param('publicationId') publicationId: string,
    @Body() body: { taskId: string; reason: string; replacementOfficialId?: string | null },
    @Request() req: ExpressRequest
  ) {
    const result = await this.correctionService.request(this.actor(req), publicationId, body)
    await this.screenNotifyService.notifyByPublicationId(publicationId, BoardDisplayKindEnum.LIVE_BATTLE)
    return result
  }

  @ApiOperation({ summary: '复核更正案（需另一名裁判长或主评审）' })
  @Post('/officiating/review/corrections/:caseId/review')
  async reviewCorrection(
    @Param('caseId') caseId: string,
    @Body() body: { approve: boolean; note?: string },
    @Request() req: ExpressRequest
  ) {
    const result = await this.correctionService.review(this.actor(req), caseId, body)
    await this.screenNotifyService.notifyByCorrectionCaseId(caseId, BoardDisplayKindEnum.LIVE_BATTLE)
    return result
  }

  @ApiOperation({ summary: '排名预览' })
  @Post('/officiating/review/ranking-scopes/:groupId/preview')
  previewRanking(@Param('groupId') groupId: string, @Body() body: TieDecisionBody, @Request() req: ExpressRequest) {
    return this.rankingService.getPreview(this.actor(req), groupId, this.parseDecisions(body))
  }

  @ApiOperation({ summary: '确认排名' })
  @Post('/officiating/review/ranking-scopes/:groupId/confirm')
  async confirmRanking(
    @Param('groupId') groupId: string,
    @Body() body: TieDecisionBody,
    @Request() req: ExpressRequest
  ) {
    const result = await this.rankingService.confirm(this.actor(req), groupId, this.parseDecisions(body))
    await this.screenNotifyService.notifyByGroupId(groupId, BoardDisplayKindEnum.RANKING)
    return result
  }

  @ApiOperation({ summary: '锁定排名' })
  @Post('/officiating/review/ranking-scopes/:groupId/lock')
  async lockRanking(@Param('groupId') groupId: string, @Request() req: ExpressRequest) {
    const result = await this.rankingService.lock(this.actor(req), groupId)
    await this.screenNotifyService.notifyByGroupId(groupId, BoardDisplayKindEnum.RANKING)
    return result
  }
}
