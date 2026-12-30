import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { ApiProperty } from '@nestjs/swagger'
import { IsString } from 'class-validator'

export class ModifyPlayerUserInfoBodyDTO {
  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  nickname: string

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  avatar: string
}
