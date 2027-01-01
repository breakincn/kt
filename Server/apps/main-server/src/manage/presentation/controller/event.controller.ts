import { QueryService } from '../../../query/query.service'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { EventService } from '../../application/service/event.service'
import {
  ChangeEventNameBodyDTO,
  ChangeEventStyleBodyDTO,
  ChangeEventTypeBodyDTO
} from '../dto/change-event.body.dto'
import { BibNoSpecDTO, CreateEventBodyDTO } from '../dto/create-event.body.dto'
import { IsPublicApi } from './../../../user/infrastructure/decorators/is-public-api.decorator'
import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class EventController {
  constructor(
    private readonly eventService: EventService,
    private readonly queryService: QueryService
  ) {}

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '获取比赛项目的列表' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/matches/:matchId/events')
  public async listEvents(@Param('matchId') matchId: string) {
    return this.queryService.getEventsOfMatch(matchId)
  }

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '获取某个比赛项目的具体信息' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/events/:eventId')
  public async getEvent(@Param('eventId') eventId: string) {
    return this.queryService.getEvent(eventId)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '为某场赛事创建比赛项目' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.EVENT_WRITE)
  @Post('/matches/:matchId/events')
  public async createEvent(
    @Param('matchId') matchId: string,
    @Body() body: CreateEventBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    const props = { name: body.name, type: body.type, style: body.style, bibNoSpec: body.bibNoSpec }
    await this.eventService.createEvent(tenantId, matchId, props)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '修改比赛项目（名称 / 类型 / 舞种 / 号码牌规则）' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.EVENT_WRITE)
  @Put('/events/:eventId')
  public async updateEvent(
    @Param('eventId') eventId: string,
    @Body() body: CreateEventBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.eventService.updateEvent(tenantId, eventId, {
      name: body.name,
      type: body.type,
      style: body.style,
      bibNoSpec: body.bibNoSpec
    })
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '更改比赛项目的名称' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.EVENT_WRITE)
  @Patch('/events/:eventId/name')
  public async changeName(
    @Param('eventId') eventId: string,
    @Body() body: ChangeEventNameBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.eventService.changeName(tenantId, eventId, body.name)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '更改比赛项目的类型' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.EVENT_WRITE)
  @Patch('/events/:eventId/type')
  public async changeType(
    @Param('eventId') eventId: string,
    @Body() body: ChangeEventTypeBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.eventService.changeType(tenantId, eventId, body.type)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '更改比赛项目的舞种' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.EVENT_WRITE)
  @Patch('/events/:eventId/style')
  public async changeStyle(
    @Param('eventId') eventId: string,
    @Body() body: ChangeEventStyleBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.eventService.changeStyle(tenantId, eventId, body.style)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '更改比赛项目的号码牌规则' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.EVENT_WRITE)
  @Patch('/events/:eventId/bib-no-spec')
  public async changeBibNoSpec(
    @Param('eventId') eventId: string,
    @Body() body: BibNoSpecDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.eventService.changeBibNoSpec(tenantId, eventId, body)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '删除比赛项目' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.EVENT_WRITE)
  @Delete('/events/:eventId')
  public async deleteEvent(@Param('eventId') eventId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.eventService.deleteEvent(tenantId, eventId)
  }

  /**
   * 历史路由：早期把「删除」挂在 PATCH /events/:eventId 上，方法体是空的。
   * 这里保留为删除的别名，避免旧客户端 404；新代码请用 DELETE。
   */
  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '删除比赛项目（兼容旧路由，等价于 DELETE）' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.EVENT_WRITE)
  @Patch('/events/:eventId')
  public async deleteEventLegacy(@Param('eventId') eventId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.eventService.deleteEvent(tenantId, eventId)
  }
}
