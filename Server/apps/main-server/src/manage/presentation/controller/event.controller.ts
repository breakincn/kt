import { QueryService } from '../../../query/query.service'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { EventService } from '../../application/service/event.service'
import { CreateEventBodyDTO } from '../dto/create-event.body.dto'
import { IsPublicApi } from './../../../user/infrastructure/decorators/is-public-api.decorator'
import { Body, Controller, Get, Param, Patch, Post, Request } from '@nestjs/common'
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
  @ApiOperation({ summary: '更改比赛项目的名称' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @Patch('/events/:eventId/name')
  public async changeName() {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '更改比赛项目的类型' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @Patch('/events/:eventId/type')
  public async changeType() {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '删除比赛项目' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @Patch('/events/:eventId')
  public async deleteEvent() {}
}
