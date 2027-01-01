import { QueryService } from '../../../query/query.service'
import { getPaginateFromQueryObj } from '../../../shared/paginate/get-paginate-from-query-obj.util'
import { PaginateReqDTO } from '../../../shared/paginate/paginate.req.dto'
import { IsPublicApi } from '../../../user/infrastructure/decorators/is-public-api.decorator'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { MomentService } from '../../application/service/moment.service'
import { CreateMomentsBodyDTO } from '../dto/create-moments.body.dto'
import { DeleteMomentsBodyDTO } from '../dto/delete-moments.body.dto'
import { UpdateMomentBodyDTO } from '../dto/update-moment.body.dto'
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class MomentController {
  constructor(
    private readonly momentService: MomentService,
    private readonly queryService: QueryService
  ) {}

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '列表某场比赛的瞬间' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/matches/:matchId/moments')
  public async getMomentsOfMatch(@Param('matchId') matchId: string, @Query() options: PaginateReqDTO) {
    const paginateObject = getPaginateFromQueryObj(options)
    const result = await this.queryService.getMomentsOfMatch(matchId, paginateObject)
    return result
  }

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '列表某个赛季的瞬间' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/seasons/:seasonId/moments')
  public async queryMomentsOfSeason(@Param('seasonId') seasonId: string, @Query() options: PaginateReqDTO) {
    const paginateObject = getPaginateFromQueryObj(options)
    const result = await this.queryService.getMomentsOfSeason(seasonId, paginateObject)
    return result
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '给某场比赛增加比赛瞬间' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.MOMENT_WRITE)
  @Post('/matches/:matchId/moments')
  public async createMoments(
    @Param('matchId') matchId: string,
    @Body() addMomentsReqDto: CreateMomentsBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.momentService.addMoments(tenantId, matchId, addMomentsReqDto.moments)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '删除瞬间' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.MOMENT_WRITE)
  @Delete('/moments')
  public async deleteMoments(@Body() deleteMomentsReqDto: DeleteMomentsBodyDTO, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.momentService.deleteMoments(tenantId, deleteMomentsReqDto.momentIds)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '更改某个瞬间的描述' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.MOMENT_WRITE)
  @Patch('/moments/:momentId')
  public async changeDescription(
    @Param('momentId') momentId: string,
    @Body() updateMomentReqDto: UpdateMomentBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.momentService.changeDescription(tenantId, momentId, updateMomentReqDto.description)
  }
}
