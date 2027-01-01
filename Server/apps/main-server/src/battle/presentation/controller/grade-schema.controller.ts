import { QueryService } from '../../../query/query.service'
import { RequirePermissions } from '../../../user/infrastructure/decorators/require-permissions.decorator'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { PermissionCode } from '../../../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { GradeSchemaService } from '../../application/service/grade-schema.service'
import { GradeSchemaBodyDTO } from '../dto/grade-schema.body.dto'
import { Body, Controller, Delete, Get, Param, Post, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class GradeSchemaController {
  constructor(
    private readonly gradeSchemaService: GradeSchemaService,
    private readonly queryService: QueryService
  ) {}

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '创建评分标准' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.GRADE_SCHEMA_WRITE)
  @Post('/grade-schemas')
  public async createGradeSchema(@Body() body: GradeSchemaBodyDTO, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.gradeSchemaService.create(tenantId, body.name, body.type, body.dimensions)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '修改评分标准' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.GRADE_SCHEMA_WRITE)
  @Post('/grade-schemas/:gradeSchemaId')
  public async updateGradeSchema(
    @Param('gradeSchemaId') gradeSchemaId: string,
    @Body() body: GradeSchemaBodyDTO,
    @Request() req: ExpressRequest
  ) {
    const tenantId = req.session.tenantId!
    await this.gradeSchemaService.update(tenantId, gradeSchemaId, body.name, body.type, body.dimensions)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '删除评分标准' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.GRADE_SCHEMA_WRITE)
  @Delete('/grade-schemas/:gradeSchemaId')
  public async deleteGradeSchema(@Param('gradeSchemaId') gradeSchemaId: string, @Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    await this.gradeSchemaService.delete(tenantId, gradeSchemaId)
  }

  @ApiTags('tenant-admin')
  @ApiOperation({ summary: '获取评分标准列表' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.TENANT_ADMIN)
  @RequirePermissions(PermissionCode.GRADE_SCHEMA_READ)
  @Get('/grade-schemas')
  public async getGradeSchemaList(@Request() req: ExpressRequest) {
    const tenantId = req.session.tenantId!
    return await this.queryService.getGradeSchemaList(tenantId)
  }
}
