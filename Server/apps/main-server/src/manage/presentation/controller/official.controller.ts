import { QueryService } from '../../../query/query.service'
import { IsPublicApi } from '../../../user/infrastructure/decorators/is-public-api.decorator'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { OfficialService } from '../../application/service/official.service'
import { CreateOfficialBodyDTO } from '../dto/create-official.body.dto'
import { UpdateIntroductionBodyDTO } from '../dto/update-introduction.body.dto'
import { Body, Controller, Delete, Get, Param, Post, Put, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'
import _ from 'lodash'

@Controller({ version: '1' })
export class OfficialController {
  constructor(
    private readonly officialService: OfficialService,
    private readonly queryService: QueryService
  ) {}

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '获取/过滤某场赛事的官员列表' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/matches/:matchId/officials')
  public async queryOfficialsOfMatch(@Param('matchId') matchId: string) {
    const officials = await this.queryService.getOfficialsOfMatch(matchId)
    const result = _.chain(officials).groupBy('type').value()
    return result
  }

  @ApiTags('tenant-admin', 'player')
  @ApiOperation({ summary: '获取官员介绍' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('/officials/:officialId/introduction')
  public async getIntroduction(@Param('officialId') officialId: string) {
    return this.queryService.getIntroductionOfOfficial(officialId)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '为某场赛事添加官员' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.OFFICIAL_WRITE)
  @Post('/matches/:matchId/officials')
  public async createOfficial(
    @Param('matchId') matchId: string,
    @Body() body: CreateOfficialBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    const props = {
      name: body.name,
      title: body.title,
      type: body.functionType,
      country: body.country,
      avatar: body.avatar ?? null
    }
    await this.officialService.createOfficial(tenantId, matchId, props)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '创建官员介绍' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.OFFICIAL_WRITE)
  @Post('/officials/:officialId/introduction')
  public async createIntroduction(
    @Param('officialId') officialId: string,
    @Body() introduction: UpdateIntroductionBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.officialService.changeIntroduction(tenantId, officialId, introduction.content)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '修改官员信息' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.OFFICIAL_WRITE)
  @Put('/officials/:officialId')
  public async updateOfficial(
    @Param('officialId') officialId: string,
    @Body() body: CreateOfficialBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    const props = {
      name: body.name,
      title: body.title,
      country: body.country,
      avatar: body.avatar ?? null
    }
    await this.officialService.updateOfficial(tenantId, officialId, props)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '删除官员' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.OFFICIAL_WRITE)
  @Delete('/officials/:officialId')
  public async deleteOfficial(@Param('officialId') officialId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.officialService.deleteOfficial(tenantId, officialId)
  }
}
