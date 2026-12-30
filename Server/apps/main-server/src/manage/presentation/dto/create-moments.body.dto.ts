import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { ArrayNotEmpty, IsArray, IsNotEmpty, IsString, ValidateNested } from 'class-validator'

class MomentDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  momentUrl: string

  @ApiProperty({ type: String })
  @IsString()
  description: string
}

export class CreateMomentsBodyDTO {
  @ApiProperty({ type: [MomentDTO] })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested()
  @Type(() => MomentDTO)
  moments: MomentDTO[]
}
