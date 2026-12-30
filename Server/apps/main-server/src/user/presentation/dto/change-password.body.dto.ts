import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class ChangePasswordBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  oldPassword: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  newPassword: string
}
