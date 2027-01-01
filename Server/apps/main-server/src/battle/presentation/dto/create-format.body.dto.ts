import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { GradeTypeEnum } from '../../type/grade-type.enum'
import { PhaseTypeEnum } from '../../type/phase-type.enum'
import { ApiExtraModels, ApiProperty, getSchemaPath } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsString,
  ValidateNested
} from 'class-validator'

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

class GradeDTO {
  @ApiProperty({ enum: GradeTypeEnum })
  @IsNotEmpty()
  @IsEnum(GradeTypeEnum)
  type: GradeTypeEnum

  @ApiProperty({ type: [DimensionDTO] })
  @IsNotEmpty()
  @IsArray()
  @ArrayNotEmpty()
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  dimensions: DimensionDTO[]
}

class SelectionSchemaDTO {
  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  promotion: number

  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  onFloor: number

  @ApiProperty({ type: GradeDTO })
  @IsNotEmpty()
  @IsObject()
  @ValidateNested()
  grade: GradeDTO
}

class QualificationSchemaDTO {
  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  promotion: number

  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  rounds: number

  @ApiProperty({ type: GradeDTO })
  @IsNotEmpty()
  @IsObject()
  @ValidateNested()
  grade: GradeDTO
}

class RoundRobinSchemaDTO {
  @ApiProperty({ type: GradeDTO })
  @IsNotEmpty()
  @IsObject()
  @ValidateNested()
  grade: GradeDTO
}

class StepDTO {
  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  rounds: number
}

class KnockoutSchemaDTO {
  @ApiProperty({ type: GradeDTO })
  @IsNotEmpty()
  @IsObject()
  @ValidateNested()
  grade: GradeDTO

  @ApiProperty({ type: [StepDTO] })
  @IsNotEmpty()
  @IsArray()
  @ArrayNotEmpty()
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  steps: StepDTO[]
}

@ApiExtraModels(SelectionSchemaDTO, QualificationSchemaDTO, RoundRobinSchemaDTO, KnockoutSchemaDTO)
class PlanDTO {
  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  id: string | null

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({ enum: PhaseTypeEnum })
  @IsNotEmpty()
  @IsEnum(PhaseTypeEnum)
  type: PhaseTypeEnum

  @ApiProperty({
    type: 'object',
    required: true,
    oneOf: [
      { $ref: getSchemaPath(SelectionSchemaDTO) },
      { $ref: getSchemaPath(QualificationSchemaDTO) },
      { $ref: getSchemaPath(RoundRobinSchemaDTO) },
      { $ref: getSchemaPath(KnockoutSchemaDTO) }
    ]
  })
  @IsObject()
  @ValidateNested()
  schema: SelectionSchemaDTO | QualificationSchemaDTO | RoundRobinSchemaDTO | KnockoutSchemaDTO
}

export class CreateFormatBodyDTO {
  @ApiProperty({ type: [PlanDTO] })
  @ArrayNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  // 没有 @Type 时 class-validator 不知道数组元素类型，@ValidateNested({ each: true }) 不会校验任何元素
  @Type(() => PlanDTO)
  plans: PlanDTO[]
}
