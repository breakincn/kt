import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class ResetSubAccountPasswordBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  newPassword: string
}
