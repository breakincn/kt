import { TransformDateStrToDate } from '../../../shared/utils/validate-and-translate/date-str-to-date.decorator'
import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { PhaseAliasEnum } from '../../type/phase-alias.enum'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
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
  @IsInt()
  @Type(() => Number)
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
  @IsArray()
  referees: string[][]
}

class SchedulePlanDTO {
  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  id: string | null

  // 注意：这里不能叠加 @IsDateString()。全局 ValidationPipe 开了 transform，
  // @TransformDateStrToDate() 会先把字符串转成 Date，校验时拿到的已经是 Date 对象，
  // isDateString(Date) 恒为 false，会导致任何非空时间都被判 400。
  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @TransformDateStrToDate()
  expectedStartFrom: Date | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @TransformDateStrToDate()
  expectedEndAt: Date | null

  @ApiProperty({ type: [SectionDTO] })
  @ArrayNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionDTO)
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
  @ValidateNested({ each: true })
  @Type(() => SchedulePlanDTO)
  plans: SchedulePlanDTO[]
}
