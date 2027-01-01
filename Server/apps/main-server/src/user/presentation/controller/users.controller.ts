import { getPaginateFromQueryObj } from '../../../shared/paginate/get-paginate-from-query-obj.util'
import { UserService } from '../../application/service/user.service'
import { AllowAnyAuthenticated } from '../../infrastructure/decorators/allow-any-authenticated.decorator'
import { RequireUserRoles } from '../../infrastructure/decorators/require-roles.decorator'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { CreateTenantAdminBodyDTO } from '../dto/create-tenant-admin.body.dto'
import { FilterUserOptionsQueryDTO } from '../dto/filter-user-options.query.dto'
import { ModifyPlayerUserInfoBodyDTO } from '../dto/modify-player-user-info.body.dto'
import { Body, Controller, Get, Patch, Post, Query, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class UsersController {
  constructor(private readonly userService: UserService) {}

  @ApiTags('admin')
  @ApiOperation({ summary: 'list or filter all users' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.ADMIN)
  @Get('/users')
  public async filterUsers(@Query() options: FilterUserOptionsQueryDTO) {
    const queryObject = {
      accountLike: options.account,
      role: options.role
    }
    const paginateObject = getPaginateFromQueryObj(options)
    const result = await this.userService.filterUsers(queryObject, paginateObject)
    return {
      data: result.data.map((user) => {
        return {
          id: user.id.value,
          nickname: user.nickname?.value ?? null,
          avatar: user.avatar?.fullUrl ?? null,
          role: user.role.name,
          isBlocked: user.isBlocked,
          tenantId: user.tenantId?.value ?? null
        }
      }),
      pagination: result.pagination
    }
  }

  @ApiTags('admin')
  @ApiOperation({ summary: 'create a tenant admin' })
  @ApiResponse({ status: 200, description: '' })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.ADMIN)
  @Post('/users/tenant-admins')
  public async createTenantAdmin(@Body() dto: CreateTenantAdminBodyDTO) {
    await this.userService.createTenantAdmin({
      tenantId: dto.tenantId,
      username: dto.username,
      password: dto.password,
      phone: dto.phone ?? undefined,
      email: dto.email ?? undefined
    })
  }

  @ApiTags('player')
  @ApiOperation({ summary: '获取用户的基本信息' })
  @ApiResponse({ status: 200, description: '' })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER, UserRoleTypeEnum.TENANT_ADMIN)
  @AllowAnyAuthenticated()
  @Get('/user')
  public async getMyUserInfo(@Request() req: ExpressRequest) {
    const userId = req.session.userId
    const user = await this.userService.getUserById(userId)
    return {
      nickname: user.nickname?.value ?? null,
      avatar: user.avatar?.fullUrl ?? null
    }
  }

  @ApiTags('player')
  @ApiOperation({ summary: '修改用户的基本信息' })
  @ApiResponse({ status: 200, description: '' })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Patch('/user')
  public async modifyMyUserInfo(@Body() body: ModifyPlayerUserInfoBodyDTO, @Request() req: ExpressRequest) {
    const userId = req.session.userId
    await this.userService.modifyUserInfo(userId, body)
  }
}
