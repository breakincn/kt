import { TransformDateStrToDate } from '../../../shared/utils/validate-and-translate/date-str-to-date.decorator'
import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { PhaseAliasEnum } from '../../type/phase-alias.enum'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsString,
  ValidateNested
} from 'class-validator'

class SectionDTO {
  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  id: string | null

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  phaseId: string

  @ApiProperty({ enum: PhaseAliasEnum })
  @IsNotEmpty()
  @IsEnum(PhaseAliasEnum)
  alias: PhaseAliasEnum

  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  cypher: number
}

class ArenaSchemaDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({
    type: 'array',
    items: {
      type: 'array',
      items: {
        type: 'string'
      }
    }
  })
  referees: string[][]
}

class SchedulePlanDTO {
  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  id: string | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsDateString()
  @TransformDateStrToDate()
  expectedStartFrom: Date | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsDateString()
  @TransformDateStrToDate()
  expectedEndAt: Date | null

  @ApiProperty({ type: [SectionDTO] })
  @ArrayNotEmpty()
  @IsArray()
  @ValidateNested()
  sections: SectionDTO[]

  @ApiProperty({ type: ArenaSchemaDTO, nullable: true })
  @IsNullable()
  @IsObject()
  @Type(() => ArenaSchemaDTO)
  @ValidateNested()
  arenaSchema: ArenaSchemaDTO | null
}

export class CreateScheduleBodyDTO {
  @ApiProperty({ type: [SchedulePlanDTO] })
  @ArrayNotEmpty()
  @IsArray()
  @ValidateNested()
  plans: SchedulePlanDTO[]
}
