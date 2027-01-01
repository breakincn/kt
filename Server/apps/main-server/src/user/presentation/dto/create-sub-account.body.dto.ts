import { SubRoleTypeEnum } from '../../types/sub-role-type.enum'
import { ApiProperty } from '@nestjs/swagger'
import { IsEnum, IsNotEmpty, IsString } from 'class-validator'

export class CreateSubAccountBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  username: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  password: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  nickname: string

  @ApiProperty({ enum: SubRoleTypeEnum })
  @IsEnum(SubRoleTypeEnum)
  subRole: SubRoleTypeEnum
}
