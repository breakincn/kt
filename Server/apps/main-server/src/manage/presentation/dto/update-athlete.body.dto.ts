import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class UpdateAthleteBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  nickname: string

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  club: string | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  country: string | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  artPhoto: string | null
}
