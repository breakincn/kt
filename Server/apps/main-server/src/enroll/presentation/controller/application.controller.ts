import { QueryService } from '../../../query/query.service'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { ApplicationService } from '../../application/service/application.service'
import { SubmitApplicationBodyDTO } from '../dto/submit-application.body.dto'
import { Body, Controller, Get, Param, Post, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class ApplicationController {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly queryService: QueryService
  ) {}

  @ApiTags('player')
  @ApiOperation({ summary: '获取我提交的所有报名申请的列表' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Get('/applications/submit_by_me')
  public async getApplicationsSubmitByMe(@Request() req: ExpressRequest) {
    const userId = req.session.userId
    return await this.queryService.getApplicationsSubmitByUser(userId)
  }

  @ApiTags('player')
  @ApiOperation({ summary: '获取我参与的报名' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Get('/applications/have_me')
  public async getApplicationsHaveMe(@Request() req: ExpressRequest) {
    const userId = req.session.userId
    return await this.queryService.getApplicationsHasUser(userId)
  }

  @ApiTags('player')
  @ApiOperation({ summary: '提交报名' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Post('/activities/:activityId/applications')
  public async submitApplications(
    @Body() body: SubmitApplicationBodyDTO,
    @Request() req: ExpressRequest,
    @Param('activityId') activityId: string
  ) {
    const userId = req.session.userId
    await this.applicationService.submitApplication(userId, activityId, body.basic, body.profiles)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '获取待审核/已审核的报名' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.APPLICATION_READ)
  @Get('/activities/:activityId/applications')
  public async getApplications(@Param('activityId') activityId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    return await this.queryService.getApplicationsByActivityId(activityId, tenantId)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '获取待审核/已审核的报名' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.APPLICATION_READ)
  @Get('/applications/:applicationId')
  public async getApplication(@Param('applicationId') applicationId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    return await this.queryService.getApplicationById(applicationId, tenantId)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '审核通过报名' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.APPLICATION_APPROVE)
  @Post('/applications/:applicationId/approve')
  public async approveApplication(@Param('applicationId') applicationId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.applicationService.approveApplications(tenantId, [applicationId])
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '审核退回报名' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.APPLICATION_APPROVE)
  @Post('/applications/:applicationId/reject')
  public async rejectApplication(@Param('applicationId') applicationId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.applicationService.rejectApplications(tenantId, [applicationId])
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '签到' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN, UserRoleTypeEnum.CHECK_IN)
  @RequirePermissions(PermissionCode.APPLICATION_CHECKIN)
  @Post('/applications/:applicationId/check-in')
  public async checkIn(@Param('applicationId') applicationId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.applicationService.checkInApplications(tenantId, [applicationId])
  }
}
