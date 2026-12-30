import { PaginateReqDTO } from '../../../shared/paginate/paginate.req.dto'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsEnum, IsOptional, IsString } from 'class-validator'

export class FilterUserOptionsQueryDTO extends PaginateReqDTO {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  account: string | undefined

  @ApiPropertyOptional({ enum: UserRoleTypeEnum })
  @IsOptional()
  @IsEnum(UserRoleTypeEnum)
  role: UserRoleTypeEnum | undefined
}
