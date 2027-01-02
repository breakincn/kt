import { BoardDisplayKindEnum } from '../../../battle/type/board-display-kind.enum'
import { ScreenNotifyService } from '../../../screen/application/service/screen-notify.service'
import { AllowAnyAuthenticated } from '../../../user/infrastructure/decorators/allow-any-authenticated.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { OfficiatingRankingService } from '../../application/officiating-ranking.service'
import { OfficiatingTaskService } from '../../application/officiating-task.service'
import { Body, Controller, Get, Param, Post, Query, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@ApiTags('officiating-judge')
@ApiBearerAuth()
@Controller({ version: '1' })
export class OfficiatingJudgeController {
  constructor(
    private readonly taskService: OfficiatingTaskService,
    private readonly rankingService: OfficiatingRankingService,
    private readonly screenNotifyService: ScreenNotifyService
  ) {}

  @ApiOperation({ summary: '当前执裁身份能力' })
  @RequireUserRoles(
    UserRoleTypeEnum.JUDGE,
    UserRoleTypeEnum.HEAD_JUDGE,
    UserRoleTypeEnum.CHAIR,
    UserRoleTypeEnum.TENANT_ADMIN
  )
  @AllowAnyAuthenticated()
  @Get('/officiating/me')
  me(@Request() req: ExpressRequest) {
    return {
      userId: req.session.userId,
      role: req.session.role,
      tenantId: req.session.tenantId,
      canJudge: req.session.role === UserRoleTypeEnum.JUDGE,
      canReview: [UserRoleTypeEnum.HEAD_JUDGE, UserRoleTypeEnum.CHAIR].includes(req.session.role),
      canAdmin: req.session.role === UserRoleTypeEnum.TENANT_ADMIN
    }
  }

  @ApiOperation({ summary: '我的执裁任务' })
  @RequireUserRoles(UserRoleTypeEnum.JUDGE)
  @Get('/officiating/tasks')
  listTasks(@Request() req: ExpressRequest) {
    return this.taskService.listMyTasks(req.session.userId)
  }

  @ApiOperation({ summary: '执裁任务详情' })
  @RequireUserRoles(UserRoleTypeEnum.JUDGE)
  @Get('/officiating/tasks/:taskId')
  getTask(@Param('taskId') taskId: string, @Request() req: ExpressRequest) {
    return this.taskService.getTaskDetail(req.session.userId, taskId)
  }

  @ApiOperation({ summary: '提交评分卡' })
  @RequireUserRoles(UserRoleTypeEnum.JUDGE)
  @Post('/officiating/tasks/:taskId/submissions')
  async submit(
    @Param('taskId') taskId: string,
    @Body() body: { roundId?: string; input: unknown; idempotencyKey: string },
    @Request() req: ExpressRequest
  ) {
    const result = await this.taskService.submitCard({ userId: req.session.userId }, taskId, body)
    await this.screenNotifyService.notifyByTaskId(taskId, BoardDisplayKindEnum.LIVE_BATTLE)
    return result
  }

  @ApiOperation({ summary: '查看已锁定排名' })
  @RequireUserRoles(UserRoleTypeEnum.JUDGE, UserRoleTypeEnum.HEAD_JUDGE, UserRoleTypeEnum.CHAIR)
  @Get('/officiating/rankings')
  getRankings(@Query('matchId') matchId: string, @Request() req: ExpressRequest) {
    return this.rankingService.getLockedForMatch(
      { userId: req.session.userId, tenantId: req.session.tenantId },
      matchId
    )
  }
}
