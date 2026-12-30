import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { ArrayNotEmpty, IsArray, IsNotEmpty, IsObject, IsString, ValidateNested } from 'class-validator'

class BasicDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  phone: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  representId: string
}

class ProfileDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  phone: string

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  idCard: string | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  emergency: string | null

  @ApiProperty({ type: [String], nullable: true })
  @IsNullable()
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  idCardPhoto: string[] | null

  @ApiProperty({ type: [String], nullable: true })
  @IsNullable()
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  insurance: string[] | null

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  athleteId: string
}

export class SubmitApplicationBodyDTO {
  @ApiProperty({ type: BasicDTO })
  @IsNotEmpty()
  @IsObject()
  @ValidateNested()
  @Type(() => BasicDTO)
  basic: BasicDTO

  @ApiProperty({ type: [ProfileDTO] })
  @IsNotEmpty()
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested()
  @Type(() => ProfileDTO)
  profiles: ProfileDTO[]
}
