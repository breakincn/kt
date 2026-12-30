import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { ApiProperty } from '@nestjs/swagger'
import { ArrayNotEmpty, IsArray, IsNotEmpty, IsString } from 'class-validator'

export class ModifyCardBodyDTO {
  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  @IsNotEmpty()
  name: string | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  @IsNotEmpty()
  phone: string | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  @IsNotEmpty()
  idCard: string | null

  @ApiProperty({ type: [String], nullable: true })
  @IsNullable()
  @IsArray()
  @ArrayNotEmpty()
  idCardPhoto: string[] | null

  @ApiProperty({ type: [String], nullable: true })
  @IsNullable()
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  insurance: string[] | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  @IsNotEmpty()
  emergency: string | null
}
