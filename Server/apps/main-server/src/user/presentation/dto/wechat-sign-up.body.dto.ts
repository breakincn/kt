import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class WechatSignUpBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  code: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  username: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  password: string
}
