import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { DanceStyleEnum } from '../../types/dance-style.enum'
import { EventTypeEnum } from '../../types/event-type.enum'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsEnum, IsNotEmpty, IsNumber, IsObject, IsString, ValidateNested } from 'class-validator'

export class BibNoSpecDTO {
  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  prefix: string | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  suffix: string | null

  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  startNo: number

  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  endNo: number
}

export class CreateEventBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({ enum: EventTypeEnum })
  @IsNotEmpty()
  @IsEnum(EventTypeEnum)
  type: EventTypeEnum

  @ApiProperty({ enum: DanceStyleEnum })
  @IsNotEmpty()
  @IsEnum(DanceStyleEnum)
  style: DanceStyleEnum

  @ApiProperty({ type: BibNoSpecDTO })
  @IsNotEmpty()
  @IsObject()
  @ValidateNested()
  @Type(() => BibNoSpecDTO)
  bibNoSpec: BibNoSpecDTO
}
