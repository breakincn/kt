import { GradeTypeEnum } from '../../type/grade-type.enum'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsEnum, IsNotEmpty, IsNumber, IsString, ValidateNested } from 'class-validator'

class DimensionDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  value: number
}

export class GradeSchemaBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({ enum: GradeTypeEnum })
  @IsNotEmpty()
  @IsEnum(GradeTypeEnum)
  type: GradeTypeEnum

  @ApiProperty({ type: [DimensionDTO] })
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => DimensionDTO)
  dimensions: DimensionDTO[]
}
