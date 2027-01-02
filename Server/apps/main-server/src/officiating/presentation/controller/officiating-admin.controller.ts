import { BoardDisplayKindEnum } from '../../../battle/type/board-display-kind.enum'
import { ScreenNotifyService } from '../../../screen/application/service/screen-notify.service'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { RequireTenantOwner } from '../../../user/infrastructure/decorators/require-tenant-owner.decorator'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { OfficiatingAdvancementService } from '../../application/officiating-advancement.service'
import { OfficiatingPublicationService } from '../../application/officiating-publication.service'
import { OfficiatingRuleService } from '../../application/officiating-rule.service'
import { JudgingRule } from '../../domain/judging-rule'
import { Body, Controller, Get, Param, Post, Query, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@ApiTags('officiating-admin')
@ApiBearerAuth()
@RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
@RequireTenantOwner()
@Controller({ version: '1' })
export class OfficiatingAdminController {
  constructor(
    private readonly publicationService: OfficiatingPublicationService,
    private readonly ruleService: OfficiatingRuleService,
    private readonly advancementService: OfficiatingAdvancementService,
    private readonly screenNotifyService: ScreenNotifyService
  ) {}

  private actor(req: ExpressRequest) {
    return { userId: req.session.userId, tenantId: req.session.tenantId as string }
  }

  @ApiOperation({ summary: '获取赛事的执裁发布基础数据' })
  @Get('/officiating/admin/matches/:matchId/setup')
  async getSetup(@Param('matchId') matchId: string, @Request() req: ExpressRequest) {
    return this.publicationService.getAdminSetup(this.actor(req), matchId)
  }

  @ApiOperation({ summary: '获取阶段的场次列表' })
  @Get('/officiating/admin/phases/:phaseId/battles')
  async getBattles(@Param('phaseId') phaseId: string, @Request() req: ExpressRequest) {
    return this.publicationService.getBattlesForPhase(this.actor(req), phaseId)
  }

  @ApiOperation({ summary: '发布前预检' })
  @Get('/officiating/admin/battles/:battleId/preflight')
  async preflight(
    @Param('battleId') battleId: string,
    @Query('ruleConfigId') ruleConfigId: string | undefined,
    @Query('redBreakerId') redBreakerId: string | undefined,
    @Request() req: ExpressRequest
  ) {
    return this.publicationService.preflightBattle(this.actor(req), battleId, {
      ruleConfigId: ruleConfigId || null,
      redBreakerId: redBreakerId || null
    })
  }

  @ApiOperation({ summary: '保存发布草稿' })
  @Post('/officiating/admin/publications')
  async saveDraft(
    @Body()
    body: {
      battleId: string
      judgeOfficialIds: string[]
      ruleConfigId?: string | null
      redBreakerId?: string | null
    },
    @Request() req: ExpressRequest
  ) {
    return this.publicationService.saveDraft(this.actor(req), body)
  }

  @ApiOperation({ summary: '获取发布记录' })
  @Get('/officiating/admin/publications/:publicationId')
  async getPublication(@Param('publicationId') publicationId: string, @Request() req: ExpressRequest) {
    return this.publicationService.getPublication(this.actor(req), publicationId)
  }

  @ApiOperation({ summary: '发布任务' })
  @Post('/officiating/admin/publications/:publicationId/publish')
  async publish(@Param('publicationId') publicationId: string, @Request() req: ExpressRequest) {
    const result = await this.publicationService.publish(this.actor(req), publicationId)
    await this.screenNotifyService.notifyByPublicationId(publicationId, BoardDisplayKindEnum.LIVE_BATTLE)
    return result
  }

  @ApiOperation({ summary: '取消发布' })
  @Post('/officiating/admin/publications/:publicationId/cancel')
  async cancel(@Param('publicationId') publicationId: string, @Request() req: ExpressRequest) {
    const result = await this.publicationService.cancel(this.actor(req), publicationId)
    await this.screenNotifyService.notifyByPublicationId(publicationId, BoardDisplayKindEnum.LIVE_BATTLE)
    return result
  }

  @ApiOperation({ summary: '获取赛项的评分规则版本' })
  @Get('/officiating/admin/rules')
  async listRules(@Query('eventId') eventId: string, @Request() req: ExpressRequest) {
    return this.ruleService.list(this.actor(req), eventId)
  }

  @ApiOperation({ summary: '创建评分规则版本' })
  @Post('/officiating/admin/rules')
  async createRule(
    @Body() body: { eventId: string; phaseId?: string | null; name: string; config: JudgingRule },
    @Request() req: ExpressRequest
  ) {
    return this.ruleService.create(this.actor(req), body)
  }

  @ApiOperation({ summary: '获取晋级映射基础数据' })
  @Get('/officiating/admin/advancement')
  async getAdvancementSetup(@Query('matchId') matchId: string, @Request() req: ExpressRequest) {
    return this.advancementService.getSetup(this.actor(req), matchId)
  }

  @ApiOperation({ summary: '保存晋级槽位映射' })
  @Post('/officiating/admin/advancement/mappings')
  async saveAdvancementMapping(
    @Body() body: { sourceGroupId: string; sourceRank: number; targetBreakerId: string },
    @Request() req: ExpressRequest
  ) {
    return this.advancementService.saveMapping(this.actor(req), body)
  }

  @ApiOperation({ summary: '删除未应用的晋级映射' })
  @Post('/officiating/admin/advancement/mappings/:mappingId/delete')
  async deleteAdvancementMapping(@Param('mappingId') mappingId: string, @Request() req: ExpressRequest) {
    return this.advancementService.deleteMapping(this.actor(req), mappingId)
  }

  @ApiOperation({ summary: '应用晋级到目标场次槽位' })
  @Post('/officiating/admin/advancement/mappings/:mappingId/apply')
  async applyAdvancementMapping(@Param('mappingId') mappingId: string, @Request() req: ExpressRequest) {
    const result = await this.advancementService.applyMapping(this.actor(req), mappingId)
    await this.screenNotifyService.notifyByAdvancementMappingId(mappingId, BoardDisplayKindEnum.RUNNING_ORDER)
    return result
  }
}
