import { Paginate } from '../../../shared/paginate/paginate'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { User } from '../model/user.entity'

export interface UserRepo {
  getUserById(id: string): Promise<User | undefined>
  save(user: User): Promise<void>
  queryUsers(
    queryObject: { accountLike?: string; role?: UserRoleTypeEnum },
    paginateObject: Paginate
  ): Promise<{
    data: User[]
    pagination: Paginate
  }>
}

export const UserRepo = Symbol('UserRepo')
