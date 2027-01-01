import { TransformDateStrToDate } from '../../../shared/utils/validate-and-translate/date-str-to-date.decorator'
import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, ValidateIf, ValidateNested } from 'class-validator'

const isBlank = (value: unknown) => value === undefined || value === null || (typeof value === 'string' && value.trim() === '')

// 任一结构化字段非空即视为「使用结构化地址」，此时省 / 市 / 详细地址必填，区县可为空（省直辖县级市）
const hasStructuredRegion = (location: LocationDTO) =>
  !isBlank(location.province) || !isBlank(location.city) || !isBlank(location.district) || !isBlank(location.detail)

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

class LocationDTO {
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

  @ApiProperty({ type: String, nullable: true, required: false, description: '省 / 直辖市 / 自治区' })
  @ValidateIf((o: LocationDTO) => hasStructuredRegion(o))
  @IsString()
  @IsNotEmpty({ message: '请选择省' })
  province?: string | null

  @ApiProperty({ type: String, nullable: true, required: false, description: '市（直辖市为直辖市本身）' })
  @ValidateIf((o: LocationDTO) => hasStructuredRegion(o))
  @IsString()
  @IsNotEmpty({ message: '请选择市' })
  city?: string | null

  @ApiProperty({ type: String, nullable: true, required: false, description: '区 / 县 / 县级市；省直辖县级市可为空' })
  @IsOptional()
  @IsString()
  district?: string | null

  @ApiProperty({ type: String, nullable: true, required: false, description: '详细地址（街道、门牌号、场馆名）' })
  @ValidateIf((o: LocationDTO) => hasStructuredRegion(o))
  @IsString()
  @IsNotEmpty({ message: '请填写详细地址' })
  detail?: string | null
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

  @ApiProperty({ type: LocationDTO, nullable: true })
  @IsNullable()
  @IsObject()
  @ValidateNested()
  @Type(() => LocationDTO)
  location: LocationDTO | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  seasonId?: string
}
