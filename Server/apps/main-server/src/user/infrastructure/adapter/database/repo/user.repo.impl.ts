import { Paginate } from '../../../../../shared/paginate/paginate'
import { executeWithPagination } from '../../../../../shared/paginate/paginate-kysely-helper'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { User } from '../../../../domain/model/user.entity'
import { UserRepo } from '../../../../domain/port/user.repo'
import { UserRoleTypeEnum } from '../../../../types/user-role-type.enum'
import { UserMapper } from '../mapper/user.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class UserRepoImpl implements UserRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getUserById(id: string): Promise<User | undefined> {
    const userPO = await this.txHost.tx
      .selectFrom('users')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst()
    if (userPO) {
      return UserMapper.toEntity(userPO)
    }
  }

  async save(user: User): Promise<void> {
    const userPO = UserMapper.toPO(user)
    await this.txHost.tx.insertInto('users').values(userPO).onDuplicateKeyUpdate(userPO).execute()
  }

  async queryUsers(
    queryObject: { accountLike?: string; role?: UserRoleTypeEnum },
    paginateObject: Paginate
  ) {
    let query = this.txHost.tx.selectFrom('users').selectAll()
    if (queryObject.accountLike) {
      query = query.where('nickname', 'like', `%${queryObject.accountLike}%`)
    }
    if (queryObject.role) {
      query = query.where('role', '=', queryObject.role)
    }

    const result = await executeWithPagination(query, paginateObject)
    const users = result.data.map((userPO) => {
      return UserMapper.toEntity(userPO)
    })
    return {
      data: users,
      pagination: result.pagination
    }
  }
}
