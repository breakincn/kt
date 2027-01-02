import { BoardDisplayService } from '../../../screen/application/service/board-display.service'
import { BoardDisplayBodyDTO } from '../../../screen/presentation/dto/board-display.body.dto'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { ArenaService } from '../../application/service/arena.service'
import { BoardBodyDTO } from '../dto/board.body.dto'
import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class BoardController {
  constructor(
    private readonly boardService: ArenaService,
    private readonly boardDisplayService: BoardDisplayService
  ) {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '添加屏幕' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.BOARD_WRITE)
  @Post('/matches/:matchId/boards')
  public async addBoard(@Param('matchId') matchId: string, @Body() body: BoardBodyDTO, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    return this.boardService.addBoard(tenantId, matchId, body.name)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '修改屏幕' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.BOARD_WRITE)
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
  @RequirePermissions(PermissionCode.BOARD_WRITE)
  @Delete('/matches/:matchId/boards/:boardId')
  public async deleteBoard(
    @Param('matchId') matchId: string,
    @Param('boardId') boardId: string,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.boardService.deleteBoard(tenantId, matchId, boardId)
  }

  /**
   * 历史路由：删除屏幕原本挂在 POST 上，保留为别名避免旧客户端 404。
   * 新代码请用 DELETE。
   */
  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '删除屏幕（兼容旧路由，等价于 DELETE）' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.BOARD_WRITE)
  @Post('/matches/:matchId/boards/:boardId')
  public async deleteBoardLegacy(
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
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.BOARD_READ)
  @Get('/matches/:matchId/boards')
  public async getBoards(@Param('matchId') matchId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    // 旧实现漏了 return，接口永远返回空
    return this.boardService.getBoards(tenantId, matchId)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '设置屏幕当前显示内容' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.BOARD_WRITE)
  @Put('/matches/:matchId/boards/:boardId/display')
  public async setBoardDisplay(
    @Param('matchId') matchId: string,
    @Param('boardId') boardId: string,
    @Body() body: BoardDisplayBodyDTO,
    @Request() req: ExpressRequest
  ) {
    return this.boardDisplayService.setDisplay(req.session.tenantId!, matchId, boardId, body, req.session.userId)
  }
}
