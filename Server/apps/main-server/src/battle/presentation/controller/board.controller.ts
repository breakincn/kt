import { IsPublicApi } from '../../../user/infrastructure/decorators/is-public-api.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { ArenaService } from '../../application/service/arena.service'
import { BoardBodyDTO } from '../dto/board.body.dto'
import { Body, Controller, Get, Param, Patch, Post, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class BoardController {
  constructor(private readonly boardService: ArenaService) {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '添加屏幕' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @Post('/matches/:matchId/boards')
  public async addBoard(@Param('matchId') matchId: string, @Body() body: BoardBodyDTO, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.boardService.addBoard(tenantId, matchId, body.name)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '修改屏幕' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @Patch('/matches/:matchId/boards/:boardId')
  public async updateBoard(
    @Param('matchId') matchId: string,
    @Param('boardId') boardId: string,
    @Body() body: BoardBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.boardService.updateBoard(tenantId, matchId, boardId, body.name)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '删除屏幕' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @Post('/matches/:matchId/boards/:boardId')
  public async deleteBoard(
    @Param('matchId') matchId: string,
    @Param('boardId') boardId: string,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.boardService.deleteBoard(tenantId, matchId, boardId)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '获取所有屏幕' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/matches/:matchId/boards')
  public async getBoards(@Param('matchId') matchId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.boardService.getBoards(tenantId, matchId)
  }
}
