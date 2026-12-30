import { QueryService } from '../../../query/query.service'
import { IsPublicApi } from '../../../user/infrastructure/decorators/is-public-api.decorator'
import { Controller, Get, Param, Request } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class ParticipantController {
  constructor(private readonly queryService: QueryService) {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '获取参赛选手列表' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/events/:eventId/participants')
  public async getParticipants(@Param('eventId') eventId: string, @Request() _req: ExpressRequest) {
    return this.queryService.getParticipantsByEventId(eventId)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '获取参赛选手' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/participants/:participantId')
  public async getParticipant(@Param('participantId') participantId: string, @Request() _req: ExpressRequest) {
    return this.queryService.getParticipantById(participantId)
  }
}
