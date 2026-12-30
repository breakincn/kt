import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { SetMetadata } from '@nestjs/common'

export const ROLES_KEY = 'roles'
export const RequireUserRoles = (...roles: UserRoleTypeEnum[]) => SetMetadata(ROLES_KEY, roles)
