import { PaginateReqDTO } from '../../../shared/paginate/paginate.req.dto'
import { TransformDateStrToDate } from '../../../shared/utils/validate-and-translate/date-str-to-date.decorator'
import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional, IsString } from 'class-validator'

export class FilterMatchOptionsBodyDTO extends PaginateReqDTO {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  tenantId: string | undefined

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  seasonId: string | undefined

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  name: string | undefined

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @TransformDateStrToDate()
  startFrom: Date | undefined

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @TransformDateStrToDate()
  endAt: Date | undefined
}
