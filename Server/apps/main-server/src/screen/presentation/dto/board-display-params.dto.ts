import { ApiProperty } from '@nestjs/swagger'
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator'

export class BoardDisplayParamsDTO {
  @ApiProperty({ required: false, minimum: 1, maximum: 8 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(8)
  welcomeIndex?: number

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  phaseId?: string

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  groupId?: string

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  battleId?: string
}
