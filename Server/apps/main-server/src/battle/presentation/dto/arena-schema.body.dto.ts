import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'

export class ArenaSchemaBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  name: string

  @ApiProperty({
    type: 'array',
    items: {
      type: 'array',
      items: {
        type: 'string'
      }
    }
  })
  referees: string[][]
}
