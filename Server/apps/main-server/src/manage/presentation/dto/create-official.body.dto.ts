import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { OfficialFunctionTypeEnum } from '../../types/official-function-type.enum'
import { ApiProperty } from '@nestjs/swagger'
import { IsEnum, IsNotEmpty, IsString } from 'class-validator'

export class CreateOfficialBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  title: string | null

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  country: string

  @ApiProperty({ enum: OfficialFunctionTypeEnum })
  @IsNotEmpty()
  @IsEnum(OfficialFunctionTypeEnum)
  functionType: OfficialFunctionTypeEnum

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  avatar: string | null
}
