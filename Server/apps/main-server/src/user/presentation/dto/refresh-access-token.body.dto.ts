import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class RefreshAccessTokenBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  oldAccessToken: string
}
