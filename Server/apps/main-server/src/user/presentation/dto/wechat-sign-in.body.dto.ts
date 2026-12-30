import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class WechatSignInBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  code: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  account: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  password: string
}
