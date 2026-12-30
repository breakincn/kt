import { QueryService } from '../../../query/query.service'
import { getPaginateFromQueryObj } from '../../../shared/paginate/get-paginate-from-query-obj.util'
import { TenantService } from '../../application/service/tenant.service'
import { RequireUserRoles } from '../../infrastructure/decorators/require-roles.decorator'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { ChangeAvatarOfTenantBodyDTO } from '../dto/change-avatar-of-tenant.body.dto'
import { ChangeNameOfTenantBodyDTO } from '../dto/change-name-of-tenant.body.dto'
import { ChangePhoneOfTenantBodyDTO } from '../dto/change-phone-of-tenant.body.dto'
import { CreateTenantBodyDTO } from '../dto/create-tenant.body.dto'
import { FilterTenantOptionsQueryDTO } from '../dto/filter-tenant-options.query.dto'
import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags
} from '@nestjs/swagger'

@Controller({ version: '1' })
export class TenantsController {
  constructor(
    private readonly queryService: QueryService,
    private readonly tenantService: TenantService
  ) {}

  @ApiTags('admin')
  @ApiOperation({ summary: 'list or filter all tenants.' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.ADMIN)
  @Get('/tenants')
  public async filterTenants(@Query() options: FilterTenantOptionsQueryDTO) {
    const queryObject = {
      nameLike: options.name,
      phoneLike: options.phone
    }
    const paginateObject = getPaginateFromQueryObj(options)
    const result = await this.queryService.getTenants(queryObject, paginateObject)
    return result
  }

  @ApiTags('admin')
  @ApiOperation({ summary: 'get a tenant by id.' })
  @ApiParam({ name: 'tenantId', type: String })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.ADMIN)
  @Get('/tenants/:tenantId')
  public async getTenantById(@Param('tenantId') tenantId: string) {
    const tenant = await this.tenantService.getTenantById(tenantId)
    return {
      id: tenant.id.value,
      name: tenant.name.value,
      phone: tenant.phone?.number ?? null,
      avatar: tenant.avatar?.fullUrl ?? null
    }
  }

  @ApiTags('admin')
  @ApiOperation({ summary: 'create a tenant' })
  @ApiBody({ type: CreateTenantBodyDTO })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.ADMIN)
  @Post('/tenants')
  public async createTenant(@Body() dto: CreateTenantBodyDTO) {
    await this.tenantService.createTenant(dto.name, dto.phone, dto.avatar)
  }

  @ApiTags('admin')
  @ApiOperation({ summary: 'change name of a tenant' })
  @ApiBody({ type: ChangeNameOfTenantBodyDTO })
  @ApiParam({ name: 'tenantId', type: String })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.ADMIN)
  @Patch('/tenants/:tenantId/name')
  public async changeName(@Body() dto: { name: string }, @Param('tenantId') tenantId: string) {
    await this.tenantService.changeName(tenantId, dto.name)
  }

  @ApiTags('admin')
  @ApiOperation({ summary: 'change phone of a tenant' })
  @ApiBody({ type: ChangePhoneOfTenantBodyDTO })
  @ApiParam({ name: 'tenantId', type: String })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.ADMIN)
  @Patch('/tenants/:tenantId/phone')
  public async changePhone(@Body() dto: { phone: string }, @Param('tenantId') tenantId: string) {
    await this.tenantService.changePhone(tenantId, dto.phone)
  }

  @ApiTags('admin')
  @ApiOperation({ summary: 'change avatar of a tenant' })
  @ApiBody({ type: ChangeAvatarOfTenantBodyDTO })
  @ApiParam({ name: 'tenantId', type: String })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.ADMIN)
  @Patch('/tenants/:tenantId/avatar')
  public async changeAvatar(@Body() dto: { avatar: string }, @Param('tenantId') tenantId: string) {
    await this.tenantService.changeAvatar(tenantId, dto.avatar)
  }
}
