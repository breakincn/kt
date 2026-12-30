import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class CreateTenantBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  phone: string | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  avatar: string | null
}
