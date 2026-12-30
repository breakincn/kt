import { PaginateReqDTO } from '../../../shared/paginate/paginate.req.dto'
import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsString } from 'class-validator'

export class FilterSeasonOptionsQueryDTO extends PaginateReqDTO {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  tenantId: string | undefined

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  name: string | undefined
}
