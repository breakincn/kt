import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class ChangePhoneOfTenantBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  phone: string
}
