import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class Pagination {
  @ApiProperty({ type: Number, required: true })
  perPage: number

  @ApiProperty({ type: Number, required: true })
  currentPage: number

  @ApiPropertyOptional({ type: Number, required: true })
  total: number

  @ApiPropertyOptional({ type: Number, required: true })
  lastPage: number
}
