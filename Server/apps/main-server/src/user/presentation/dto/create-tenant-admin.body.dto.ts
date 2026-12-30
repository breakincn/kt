import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class CreateTenantAdminBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  tenantId: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  username: string

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  email: string | null

  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  phone: string | null

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  password: string
}
