import { getPaginateFromQueryObj } from '../shared/paginate/get-paginate-from-query-obj.util'
import { RequireTenantOwner } from '../user/infrastructure/decorators/require-tenant-owner.decorator'
import { RequireUserRoles } from '../user/infrastructure/decorators/require-roles.decorator'
import { UserRoleTypeEnum } from '../user/types/user-role-type.enum'
import { AuditLogService } from './audit-log.service'
import { FilterAuditLogsQueryDTO } from './dto/filter-audit-logs.query.dto'
import { Controller, Get, Query, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@ApiTags('tenant-admin')
@ApiBearerAuth()
@RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
@RequireTenantOwner()
@Controller({ version: '1' })
export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @ApiOperation({ summary: '查询本租户的操作审计日志' })
  @ApiResponse({ status: 200 })
  @Get('/audit-logs')
  public async list(@Query() query: FilterAuditLogsQueryDTO, @Request() req: ExpressRequest) {
    const paginate = getPaginateFromQueryObj(query)
    return await this.auditLogService.list(
      req.session.tenantId!,
      {
        actorUserId: query.actorUserId,
        action: query.action,
        startFrom: query.startFrom,
        endAt: query.endAt
      },
      paginate
    )
  }
}
