import { ScreenNotifyService } from '../../../screen/application/service/screen-notify.service'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { MatchScheduleService } from '../../application/service/schedule.service'
import { BoardDisplayKindEnum } from '../../type/board-display-kind.enum'
import { CreateScheduleBodyDTO } from '../dto/create-schedule.body.dto'
import { Body, Controller, Get, Param, Post, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class ScheduleController {
  constructor(
    private readonly scheduleService: MatchScheduleService,
    private readonly screenNotifyService: ScreenNotifyService
  ) {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '创建/修改赛程' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.SCHEDULE_WRITE)
  @Post('/matches/:matchId/schedules')
  public async createSchedule(
    @Param('matchId') matchId: string,
    @Body() body: CreateScheduleBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    const plans = body.plans
    await this.scheduleService.createOrModifySchedule(tenantId, matchId, plans)
    this.screenNotifyService.notifyMatch(matchId, BoardDisplayKindEnum.RUNNING_ORDER)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '获取所有可编排的section' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.SCHEDULE_READ)
  @Get('/matches/:matchId/available-sections')
  public async getAvailableSections(@Param('matchId') matchId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    return this.scheduleService.getAvailableSections(tenantId, matchId)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '获取赛程' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.SCHEDULE_READ)
  @Get('/matches/:matchId/schedules')
  public async getSchedule(@Param('matchId') matchId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    return this.scheduleService.getSchedule(tenantId, matchId)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '按单元生成场次' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.SCHEDULE_GENERATE)
  @Post('/matches/:matchId/schedules/units/:unitId/generate')
  public async generateUnitBattles(
    @Param('matchId') matchId: string,
    @Param('unitId') unitId: string,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    const result = await this.scheduleService.generateUnitBattles(tenantId, matchId, unitId)
    this.screenNotifyService.notifyMatch(matchId, BoardDisplayKindEnum.RUNNING_ORDER)
    return result
  }
}
