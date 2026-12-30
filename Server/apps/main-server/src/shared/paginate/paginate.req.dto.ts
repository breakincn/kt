import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsNumberString, IsOptional } from 'class-validator'

export abstract class PaginateReqDTO {
  @ApiPropertyOptional({ type: String, description: '每页的数量' })
  @IsOptional()
  @IsNumberString()
  perPage: string | undefined

  @ApiPropertyOptional({ type: String, description: '需要返回的当前页的索引' })
  @IsOptional()
  @IsNumberString()
  currentPage: string | undefined
}
