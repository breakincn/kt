import { PaginateReqDTO } from '../../shared/paginate/paginate.req.dto'
import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsString } from 'class-validator'

export class FilterAuditLogsQueryDTO extends PaginateReqDTO {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  actorUserId?: string

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  action?: string

  @ApiPropertyOptional({ type: String, description: '起始时间（ISO 字符串）' })
  @IsOptional()
  @IsString()
  startFrom?: string

  @ApiPropertyOptional({ type: String, description: '结束时间（ISO 字符串）' })
  @IsOptional()
  @IsString()
  endAt?: string
}
