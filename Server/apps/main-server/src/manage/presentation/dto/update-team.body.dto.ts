import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class UpdateTeamBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  description: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  logo: string

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  clubName: string | null
}
