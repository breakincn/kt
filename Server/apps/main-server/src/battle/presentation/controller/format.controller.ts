import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { FormatService } from '../../application/service/format.service'
import { CreateFormatBodyDTO } from '../dto/create-format.body.dto'
import { Body, Controller, Get, Param, Post, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class FormatController {
  constructor(private readonly formatService: FormatService) {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '创建/修改赛制' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.FORMAT_WRITE)
  @Post('/events/:eventId/formats')
  public async createFormat(
    @Param('eventId') eventId: string,
    @Body() body: CreateFormatBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    const plans = body.plans
    await this.formatService.createOrModifyFormat(tenantId, eventId, plans)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '获取赛制' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.FORMAT_READ)
  @Get('/events/:eventId/formats')
  public async getFormat(@Param('eventId') eventId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    return this.formatService.getFormat(tenantId, eventId)
  }
}
