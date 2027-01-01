import { QueryService } from '../../../query/query.service'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { ArenaSchemaService } from '../../application/service/arena-schema.service'
import { ArenaSchemaBodyDTO } from '../dto/arena-schema.body.dto'
import { Body, Controller, Delete, Get, Param, Patch, Post, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class ArenaSchemaController {
  constructor(
    private readonly arenaSchemaService: ArenaSchemaService,
    private readonly queryService: QueryService
  ) {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '添加屏幕配置方案' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.ARENA_SCHEMA_WRITE)
  @Post('/matches/:matchId/arena-schemas')
  public async addArenaSchema(
    @Param('matchId') matchId: string,
    @Body() body: ArenaSchemaBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.arenaSchemaService.create(tenantId, matchId, body.name, body.referees)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '修改屏幕配置方案' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.ARENA_SCHEMA_WRITE)
  @Patch('/matches/:matchId/arena-schemas/:arenaSchemaId')
  public async updateArenaSchema(
    @Param('matchId') matchId: string,
    @Param('arenaSchemaId') arenaSchemaId: string,
    @Body() body: ArenaSchemaBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.arenaSchemaService.update(tenantId, matchId, arenaSchemaId, body.name, body.referees)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '删除屏幕配置方案' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.ARENA_SCHEMA_WRITE)
  @Delete('/matches/:matchId/arena-schemas/:arenaSchemaId')
  public async deleteArenaSchema(
    @Param('matchId') matchId: string,
    @Param('arenaSchemaId') arenaSchemaId: string,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.arenaSchemaService.delete(tenantId, matchId, arenaSchemaId)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '获取屏幕配置方案列表' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.ARENA_SCHEMA_READ)
  @Get('/matches/:matchId/arena-schemas')
  public async getArenaSchemas(@Param('matchId') matchId: string, @Request() req: ExpressRequest) {
    // 旧实现只按 matchId 查，任意租户都能读到别人的舞台方案
    await this.arenaSchemaService.assertMatchOfTenant(req.session.tenantId!, matchId)
    return await this.queryService.getArenaSchemasByMatchId(matchId)
  }
}
