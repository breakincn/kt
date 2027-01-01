import { TenantService } from '../../application/service/tenant.service'
import { AllowAnyAuthenticated } from '../../infrastructure/decorators/allow-any-authenticated.decorator'
import { RequireTenantOwner } from '../../infrastructure/decorators/require-tenant-owner.decorator'
import { RequireUserRoles } from '../../infrastructure/decorators/require-roles.decorator'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { ChangeAvatarOfTenantBodyDTO } from '../dto/change-avatar-of-tenant.body.dto'
import { ChangeNameOfTenantBodyDTO } from '../dto/change-name-of-tenant.body.dto'
import { ChangePhoneOfTenantBodyDTO } from '../dto/change-phone-of-tenant.body.dto'
import { Body, Controller, Get, Patch, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: 'get my tenant' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @AllowAnyAuthenticated()
  @Get('/tenant')
  public async getTenant(@Request() req: ExpressRequest) {
    const tenant = await this.tenantService.getTenantById(req.session.tenantId!)
    return {
      id: tenant.id.value,
      name: tenant.name.value,
      phone: tenant.phone?.number ?? null,
      avatar: tenant.avatar?.fullUrl ?? null
    }
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: 'change name of my tenant' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequireTenantOwner()
  @Patch('/tenant/name')
  public async changeName(@Body() dto: ChangeNameOfTenantBodyDTO, @Request() req: ExpressRequest) {
    await this.tenantService.changeName(req.session.tenantId!, dto.name)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: 'change phone of my tenant' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequireTenantOwner()
  @Patch('/tenant/phone')
  public async changePhone(
    @Body() dto: ChangePhoneOfTenantBodyDTO,
    @Request() req: ExpressRequest
  ) {
    await this.tenantService.changePhone(req.session.tenantId!, dto.phone)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: 'change avatar of my tenant' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequireTenantOwner()
  @Patch('/tenant/avatar')
  public async changeAvatar(
    @Body() dto: ChangeAvatarOfTenantBodyDTO,
    @Request() req: ExpressRequest
  ) {
    await this.tenantService.changeAvatar(req.session.tenantId!, dto.avatar)
  }
}
