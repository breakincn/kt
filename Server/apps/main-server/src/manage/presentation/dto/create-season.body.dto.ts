import { TransformDateStrToDate } from '../../../shared/utils/validate-and-translate/date-str-to-date.decorator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsNotEmpty, IsOptional, IsString } from 'class-validator'

export class CreateSeasonBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  logo?: string

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  visual?: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  startFrom: Date

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  endAt: Date
}
