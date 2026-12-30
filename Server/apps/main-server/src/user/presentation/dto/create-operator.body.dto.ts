import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { ApiProperty } from '@nestjs/swagger'
import { IsEnum, IsNotEmpty, IsString } from 'class-validator'

export class CreateOperatorBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  email: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  password: string

  @ApiProperty({ enum: [UserRoleTypeEnum.CHECK_IN, UserRoleTypeEnum.CALL_ROOM] })
  @IsNotEmpty()
  @IsEnum([UserRoleTypeEnum.CHECK_IN, UserRoleTypeEnum.CALL_ROOM])
  role: UserRoleTypeEnum.CHECK_IN | UserRoleTypeEnum.CALL_ROOM
}
