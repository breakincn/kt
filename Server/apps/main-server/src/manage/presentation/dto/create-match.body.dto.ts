import { TransformDateStrToDate } from '../../../shared/utils/validate-and-translate/date-str-to-date.decorator'
import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsNotEmpty, IsNumber, IsObject, IsString, ValidateNested } from 'class-validator'

class CoordinateDTO {
  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  latitude: number

  @ApiProperty({ type: Number })
  @IsNotEmpty()
  @IsNumber()
  longitude: number
}

class Location {
  @ApiProperty({ type: CoordinateDTO, nullable: true })
  @IsNullable()
  @IsObject()
  @ValidateNested()
  @Type(() => CoordinateDTO)
  coordinate: CoordinateDTO | null

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  address: string
}

export class CreateMatchBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  visual: string | null

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  competitionStartFrom: Date

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @TransformDateStrToDate()
  competitionEndAt: Date

  @ApiProperty({ type: Location, nullable: true })
  @IsNullable()
  @IsObject()
  @ValidateNested()
  @Type(() => Location)
  location: Location | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  seasonId?: string
}
