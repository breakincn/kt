import { SubRoleTypeEnum } from '../../types/sub-role-type.enum'
import { ApiProperty } from '@nestjs/swagger'
import { IsEnum } from 'class-validator'

export class ChangeSubRoleBodyDTO {
  @ApiProperty({ enum: SubRoleTypeEnum })
  @IsEnum(SubRoleTypeEnum)
  subRole: SubRoleTypeEnum
}
