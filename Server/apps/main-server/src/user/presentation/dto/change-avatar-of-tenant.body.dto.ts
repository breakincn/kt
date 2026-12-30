import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class ChangeAvatarOfTenantBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  avatar: string
}
