import { SubAccountService } from '../../application/service/sub-account.service'
import { RequireUserRoles } from '../../infrastructure/decorators/require-roles.decorator'
import { RequireTenantOwner } from '../../infrastructure/decorators/require-tenant-owner.decorator'
import { SUB_ROLE_PERMISSIONS } from '../../types/sub-role-permission.map'
import { ALL_SUB_ROLES } from '../../types/sub-role-type.enum'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { ChangeSubAccountStatusBodyDTO } from '../dto/change-sub-account-status.body.dto'
import { ChangeSubRoleBodyDTO } from '../dto/change-sub-role.body.dto'
import { CreateSubAccountBodyDTO } from '../dto/create-sub-account.body.dto'
import { ResetSubAccountPasswordBodyDTO } from '../dto/reset-sub-account-password.body.dto'
import { Body, Controller, Get, Param, Patch, Post, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@ApiTags('tenant-admin')
@ApiBearerAuth()
@RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
@RequireTenantOwner()
@Controller({ version: '1' })
export class SubAccountController {
  constructor(private readonly subAccountService: SubAccountService) {}

  @ApiOperation({ summary: '可选子角色及其权限码' })
  @ApiResponse({ status: 200 })
  @Get('/tenant/sub-roles')
  public async getSubRoles() {
    return ALL_SUB_ROLES.map((subRole) => ({
      subRole,
      permissions: SUB_ROLE_PERMISSIONS[subRole]
    }))
  }

  @ApiOperation({ summary: '子账号列表' })
  @ApiResponse({ status: 200 })
  @Get('/tenant/sub-accounts')
  public async list(@Request() req: ExpressRequest) {
    return await this.subAccountService.list(req.session.tenantId!)
  }

  @ApiOperation({ summary: '创建子账号' })
  @ApiResponse({ status: 200 })
  @Post('/tenant/sub-accounts')
  public async create(@Body() dto: CreateSubAccountBodyDTO, @Request() req: ExpressRequest) {
    await this.subAccountService.create({
      tenantId: req.session.tenantId!,
      createdByUserId: req.session.userId,
      username: dto.username,
      password: dto.password,
      nickname: dto.nickname,
      subRole: dto.subRole
    })
  }

  @ApiOperation({ summary: '修改子账号的子角色' })
  @ApiResponse({ status: 200 })
  @Patch('/tenant/sub-accounts/:userId')
  public async changeSubRole(
    @Param('userId') userId: string,
    @Body() dto: ChangeSubRoleBodyDTO,
    @Request() req: ExpressRequest
  ) {
    await this.subAccountService.changeSubRole(req.session.tenantId!, userId, dto.subRole)
  }

  @ApiOperation({ summary: '停用/启用子账号' })
  @ApiResponse({ status: 200 })
  @Patch('/tenant/sub-accounts/:userId/status')
  public async changeStatus(
    @Param('userId') userId: string,
    @Body() dto: ChangeSubAccountStatusBodyDTO,
    @Request() req: ExpressRequest
  ) {
    await this.subAccountService.changeStatus(req.session.tenantId!, userId, dto.status)
  }

  @ApiOperation({ summary: '重置子账号密码' })
  @ApiResponse({ status: 200 })
  @Post('/tenant/sub-accounts/:userId/reset-password')
  public async resetPassword(
    @Param('userId') userId: string,
    @Body() dto: ResetSubAccountPasswordBodyDTO,
    @Request() req: ExpressRequest
  ) {
    await this.subAccountService.resetPassword(req.session.tenantId!, userId, dto.newPassword)
  }
}
