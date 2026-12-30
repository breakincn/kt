import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class UpdateIntroductionBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  content: string
}
