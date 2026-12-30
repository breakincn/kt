import { QueryService } from '../../../query/query.service'
import { DateTimeHelper } from '../../../shared/utils/date/date-time-helper'
import { IsPublicApi } from '../../../user/infrastructure/decorators/is-public-api.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { TeamService } from '../../application/service/team.service'
import { CreateTeamBodyDTO } from '../dto/create-team.body.dto'
import { JoinTeamBodyDTO } from '../dto/join-team.body.dto'
import { UpdateTeamBodyDTO } from '../dto/update-team.body.dto'
import { Body, Controller, Delete, Get, Param, Patch, Post, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class TeamController {
  constructor(
    private readonly teamService: TeamService,
    private readonly queryService: QueryService
  ) {}

  @ApiTags('player')
  @ApiOperation({ summary: '创建的团队列表' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Get('/teams/owned')
  public async getOwnedTeams(@Request() req: ExpressRequest) {
    const userId = req.session.userId
    const result = await this.queryService.getOwnedTeamsOfUser(userId)
    return result
  }

  @ApiTags('player')
  @ApiOperation({ summary: '加入的团队列表' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Get('/teams/joined')
  public async getJoinedTeams(@Request() req: ExpressRequest) {
    const userId = req.session.userId
    const result = await this.queryService.getJoinedTeamsOfUser(userId)
    return result
  }

  @ApiTags('player')
  @ApiOperation({ summary: '团队详情' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/teams/:teamId')
  public async getTeam(@Param('teamId') teamId: string) {
    const result = await this.queryService.getTeam(teamId)
    return result
  }

  @ApiTags('player')
  @ApiOperation({ summary: '创建一个团队' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Post('/teams')
  public async createTeam(@Body() body: CreateTeamBodyDTO, @Request() req: ExpressRequest) {
    const userId = req.session.userId
    const props = body
    const result = await this.teamService.createTeam(userId, props)
    return result
  }

  @ApiTags('player')
  @ApiOperation({ summary: '修改一个团队' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Patch('/teams/:teamId')
  public async updateTeam(
    @Param('teamId') teamId: string,
    @Body() body: UpdateTeamBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const userId = req.session.userId
    const props = body
    await this.teamService.updateTeam(userId, teamId, props)
  }

  @ApiTags('player')
  @ApiOperation({ summary: '创建团队邀请' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Post('/teams/:teamId')
  public async createTeamInvite(@Param('teamId') teamId: string, @Request() req: ExpressRequest) {
    const userId = req.session.userId
    const invite = await this.teamService.createInvite(userId, teamId)
    return invite
      ? {
          code: invite.code,
          expireAt: new DateTimeHelper(invite.expireAt).formatToLocalDateTimeString()
        }
      : null
  }

  @ApiTags('player')
  @ApiOperation({ summary: '加入团队' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Post('/teams/:teamId/join')
  public async joinTeam(
    @Param('teamId') teamId: string,
    @Body() body: JoinTeamBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const userId = req.session.userId
    const code = body.code
    await this.teamService.joinTeam(userId, teamId, code)
  }

  @ApiTags('player')
  @ApiOperation({ summary: '移除团队成员' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Delete('/teams/:teamId/members/:memberId')
  public async deleteTeamMember(
    @Param('teamId') teamId: string,
    @Param('memberId') memberId: string,
    @Request() req: ExpressRequest
  ) {
    const userId = req.session.userId
    await this.teamService.removeMember(userId, teamId, memberId)
  }

  @ApiTags('player')
  @ApiOperation({ summary: '退出某个团队' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Delete('/teams/:teamId/member')
  public async quitFromTeam(@Param('teamId') teamId: string, @Request() req: ExpressRequest) {
    const userId = req.session.userId
    await this.teamService.quitTeam(userId, teamId)
  }
}
