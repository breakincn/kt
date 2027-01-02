import { QueryService } from '../../../query/query.service'
import { getPaginateFromQueryObj } from '../../../shared/paginate/get-paginate-from-query-obj.util'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { MatchService } from '../../application/service/match.service'
import { ChangeMatchVisualBodyDTO } from '../dto/change-match-visual.body.dto'
import { CreateMatchBodyDTO } from '../dto/create-match.body.dto'
import { FilterMatchOptionsBodyDTO } from '../dto/filter-match-options.query.dto'
import { UpdateIntroductionBodyDTO } from '../dto/update-introduction.body.dto'
import { IsPublicApi } from './../../../user/infrastructure/decorators/is-public-api.decorator'
import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class MatchController {
  constructor(
    private readonly matchService: MatchService,
    private readonly queryService: QueryService
  ) {}

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '过滤/获取赛事列表' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/matches')
  public async getMatches(@Query() options: FilterMatchOptionsBodyDTO, @Request() req: ExpressRequest) {
    const queryObject = {
      // 登录用户只能看到自己租户的赛事；匿名与选手（无租户）保持原有按参数过滤的行为
      tenantId: req.session?.tenantId ?? options.tenantId,
      seasonId: options.seasonId,
      nameLike: options.name,
      startFrom: options.startFrom,
      endAt: options.endAt
    }
    const paginateObject = getPaginateFromQueryObj(options)
    const result = await this.queryService.getMatches(queryObject, paginateObject)
    return result
  }

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '获取某场赛事' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/matches/:matchId')
  public async getMatchById(@Param('matchId') matchId: string) {
    const match = await this.queryService.getMatchById(matchId)
    return match
  }

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '获取赛事介绍' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/matches/:matchId/introduction')
  public async getIntroduction(@Param('matchId') matchId: string) {
    const introduction = await this.queryService.getIntroductionOfMatch(matchId)
    return introduction
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '创建赛事介绍' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.MATCH_WRITE)
  @Post('/matches/:matchId/introduction')
  public async createIntroduction(
    @Param('matchId') matchId: string,
    @Body() introduction: UpdateIntroductionBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.matchService.changeIntroduction(tenantId, matchId, introduction.content)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '创建赛事' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.MATCH_WRITE)
  @Post('/matches')
  public async createMatch(@Body() dto: CreateMatchBodyDTO, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    const props = {
      name: dto.name,
      visual: dto.visual,
      competitionStartFrom: dto.competitionStartFrom,
      competitionEndAt: dto.competitionEndAt,
      location: dto.location
    }
    if (dto.seasonId) {
      await this.matchService.createSubordinateMatch(tenantId, dto.seasonId, props)
    } else {
      await this.matchService.createIndependentMatch(tenantId, props)
    }
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '修改赛事' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.MATCH_WRITE)
  @Put('/matches/:matchId')
  public async updateMatch(
    @Param('matchId') matchId: string,
    @Body() dto: CreateMatchBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    const props = {
      name: dto.name,
      visual: dto.visual,
      competitionStartFrom: dto.competitionStartFrom,
      competitionEndAt: dto.competitionEndAt,
      location: dto.location,
      seasonId: dto.seasonId ?? null
    }
    await this.matchService.updateMatch(tenantId, matchId, props)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '修改赛事宣传图' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.MATCH_WRITE)
  @Patch('/matches/:matchId/visual')
  public async changeVisual(
    @Param('matchId') matchId: string,
    @Body() dto: ChangeMatchVisualBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.matchService.changeVisual(tenantId, matchId, dto.visual)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '删除赛事' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.MATCH_WRITE)
  @Delete('/matches/:matchId')
  public async deleteMatch(@Param('matchId') matchId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.matchService.deleteMatch(tenantId, matchId)
  }
}
