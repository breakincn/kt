import { QueryService } from '../../../query/query.service'
import { getPaginateFromQueryObj } from '../../../shared/paginate/get-paginate-from-query-obj.util'
import { IsPublicApi } from '../../../user/infrastructure/decorators/is-public-api.decorator'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { SeasonService } from '../../application/service/season.service'
import { CreateSeasonBodyDTO } from '../dto/create-season.body.dto'
import { FilterSeasonOptionsQueryDTO } from '../dto/filter-season-options.query.dto'
import { UpdateIntroductionBodyDTO } from '../dto/update-introduction.body.dto'
import { Body, Controller, Delete, Get, Param, Post, Put, Query, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class SeasonController {
  constructor(
    private readonly seasonService: SeasonService,
    private readonly queryService: QueryService
  ) {}

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '获取/过滤赛季列表' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/seasons')
  public async getSeasons(@Query() options: FilterSeasonOptionsQueryDTO, @Request() req: ExpressRequest) {
    // 登录用户只能看到自己租户的赛季；匿名与选手（无租户）保持原有按参数过滤的行为
    const query = { nameLike: options.name, tenantId: req.session?.tenantId ?? options.tenantId }
    const paginate = getPaginateFromQueryObj(options)
    const result = await this.queryService.getSeasons(query, paginate)
    return result
  }

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: 'get season by id' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/seasons/:seasonId')
  public async getSeasonById(@Param('seasonId') seasonId: string) {
    const season = await this.queryService.getSeasonById(seasonId)
    return season
  }

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: 'get season introduction' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/seasons/:seasonId/introduction')
  public async getIntroductionBySeasonId(@Param('seasonId') seasonId: string) {
    const introduction = await this.queryService.getIntroductionOfSeason(seasonId)
    return introduction
  }

  @ApiTags('player')
  @ApiOperation({ summary: 'top 5 latest seasons' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/top-5-latest-seasons')
  public async getTop5LatestSeasons() {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: 'create introduction' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.SEASON_WRITE)
  @Post('/seasons/:seasonId/introduction')
  public async createIntroduction(
    @Body() body: UpdateIntroductionBodyDTO,
    @Param('seasonId') seasonId: string,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    const content = body.content
    await this.seasonService.updateIntroduction(tenantId, seasonId, content)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '创建赛季' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.SEASON_WRITE)
  @Post('/seasons')
  public async createSeason(@Body() dto: CreateSeasonBodyDTO, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    const logo = dto.logo ?? null
    const visual = dto.visual ?? null
    const props = { name: dto.name, logo, visual, startFrom: dto.startFrom, endAt: dto.endAt }
    await this.seasonService.createSeason(tenantId, props)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '修改赛季' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.SEASON_WRITE)
  @Put('/seasons/:seasonId')
  public async updateSeason(
    @Param('seasonId') seasonId: string,
    @Body() dto: CreateSeasonBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    const logo = dto.logo ?? null
    const visual = dto.visual ?? null
    const props = { name: dto.name, logo, visual, startFrom: dto.startFrom, endAt: dto.endAt }
    await this.seasonService.updateSeason(tenantId, seasonId, props)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '删除赛季' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.SEASON_WRITE)
  @Delete('/seasons/:seasonId')
  public async deleteSeason(@Param('seasonId') seasonId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.seasonService.deleteSeason(tenantId, seasonId)
  }
}
