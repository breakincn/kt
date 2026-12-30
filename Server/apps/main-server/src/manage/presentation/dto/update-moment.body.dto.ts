import { IsNullable } from '../../../shared/utils/validate-and-translate/is-nullable.decorator'
import { ApiProperty } from '@nestjs/swagger'
import { IsString } from 'class-validator'

export class UpdateMomentBodyDTO {
  @ApiProperty({ type: String, nullable: true })
  @IsNullable()
  @IsString()
  description: string | null
}
