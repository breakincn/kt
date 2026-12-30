import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { ApiProperty } from '@nestjs/swagger'
import { IsEnum, IsNotEmpty, IsString } from 'class-validator'

export class CreateJudgeBodyDTO {
  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  email: string

  @ApiProperty({ type: String })
  @IsNotEmpty()
  @IsString()
  password: string

  @ApiProperty({ enum: [UserRoleTypeEnum.JUDGE] })
  @IsNotEmpty()
  @IsEnum([UserRoleTypeEnum.JUDGE])
  role: UserRoleTypeEnum.JUDGE
}
