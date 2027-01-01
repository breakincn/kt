import { QueryService } from '../../../query/query.service'
import { IsPublicApi } from '../../../user/infrastructure/decorators/is-public-api.decorator'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { ActivityService } from '../../application/service/activity.service'
import { CreateActivityBodyDTO } from '../dto/create-activity.body.dto'
import { Body, Controller, Get, Param, Patch, Post, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class ActivityController {
  constructor(
    private readonly queryService: QueryService,
    private readonly specificationService: ActivityService
  ) {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '为一个项目创建报名活动' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.ACTIVITY_WRITE)
  @Post('/activities')
  public async create(@Body() body: CreateActivityBodyDTO, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.specificationService.create(tenantId, body)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '修改报名配置' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.ACTIVITY_WRITE)
  @Patch('/activities/:activityId')
  public async UpdateActivityService(
    @Param('activityId') activityId: string,
    @Body() body: CreateActivityBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.specificationService.update(tenantId, activityId, body)
  }

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '获取某个赛事下的所有报名活动' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/match/:matchId/activities')
  public async getSpecifications(@Param('matchId') matchId: string) {
    return this.queryService.getActivitiesByMatchId(matchId)
  }

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '获取一个报名活动详情' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/activities/:activityId')
  public async getSpecification(@Param('activityId') activityId: string) {
    return this.queryService.getActivityById(activityId)
  }
}
