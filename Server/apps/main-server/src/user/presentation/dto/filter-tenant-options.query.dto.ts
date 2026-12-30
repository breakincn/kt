import { PaginateReqDTO } from '../../../shared/paginate/paginate.req.dto'
import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsString } from 'class-validator'

export class FilterTenantOptionsQueryDTO extends PaginateReqDTO {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  name: string | undefined

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  phone: string | undefined
}
