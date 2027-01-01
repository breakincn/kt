import { users } from '../../../../../shared/schemas/user.schema'
import { UserFactory } from '../../../../domain/factory/user.factory'
import { User } from '../../../../domain/model/user.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof users>>
type Insert = Insertable<Kyselify<typeof users>>

export class UserMapper {
  static toEntity(po: Select): User {
    return UserFactory.create({
      id: po.id,
      nickname: po.nickname,
      avatarUrlOrPath: po.avatarPath,
      role: po.role,
      tenantId: po.tenantId,
      isBlocked: po.isBlocked,
      isTenantOwner: po.isTenantOwner
    })
  }

  static toPO(user: User): Insert {
    return {
      id: user.id.value,
      role: user.role.name,
      avatarPath: user.avatar?.path ?? null,
      nickname: user.nickname?.value ?? null,
      tenantId: user.tenantId?.value ?? null,
      isBlocked: user.isBlocked,
      isTenantOwner: user.isTenantOwner
    }
  }
}
