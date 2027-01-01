import { GradeTypeEnum } from '../../type/grade-type.enum'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { ArrayNotEmpty, IsArray, IsEnum, IsNotEmpty, IsNumber, IsString, ValidateNested } from 'class-validator'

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
  @IsArray()
  @ArrayNotEmpty()
  // 数组必须加 each: true，否则只校验「数组本身」而不校验每个维度
  @ValidateNested({ each: true })
  @Type(() => DimensionDTO)
  dimensions: DimensionDTO[]
}
