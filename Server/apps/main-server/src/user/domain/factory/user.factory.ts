import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { PlayerCreatedEvent } from '../event/player-created.event'
import { Avatar } from '../model/avatar.vo'
import { Nickname } from '../model/nickname.vo'
import { Tenant } from '../model/tenant.entity'
import { UserRole } from '../model/user-role.vo'
import { User } from '../model/user.entity'
import { Injectable } from '@nestjs/common'

class UserBuilder extends Factory<User> {
  constructor(user: User, validators: BusinessValidator[] = []) {
    super(user, validators)
  }
}

@Injectable()
export class UserFactory {
  constructor() {}

  static create(props: {
    id: string | null
    nickname: string | null
    avatarUrlOrPath: string | null
    role: string
    tenantId: string | null
    isBlocked: boolean
    isTenantOwner?: boolean
  }) {
    const newUser = new User({
      id: props.id ? new ID(props.id) : ID.generate(),
      nickname: props.nickname ? new Nickname(props.nickname) : null,
      avatar: props.avatarUrlOrPath ? new Avatar(props.avatarUrlOrPath) : null,
      role: new UserRole(props.role),
      tenantId: props.tenantId ? new ID(props.tenantId) : null,
      isBlocked: props.isBlocked,
      isTenantOwner: props.isTenantOwner ?? false
    })
    return newUser
  }

  async createOfficial(props: { nickname: string | null; role: string; tenantId: string }) {
    const newUser = UserFactory.create({
      id: null,
      nickname: props.nickname,
      avatarUrlOrPath: null,
      role: props.role,
      tenantId: props.tenantId,
      isBlocked: false
    })
    return await new UserBuilder(newUser).build()
  }

  async createTenantAdmin(tenant: Tenant) {
    const newUser = UserFactory.create({
      id: null,
      nickname: this.generateTenantAdminNickname(),
      avatarUrlOrPath: null,
      role: UserRoleTypeEnum.TENANT_ADMIN,
      tenantId: tenant.id.value,
      isBlocked: false,
      isTenantOwner: true
    })
    return await new UserBuilder(newUser).build()
  }

  async createTenantSubAccount(props: { nickname: string; tenantId: string }) {
    const newUser = UserFactory.create({
      id: null,
      nickname: props.nickname,
      avatarUrlOrPath: null,
      role: UserRoleTypeEnum.TENANT_ADMIN,
      tenantId: props.tenantId,
      isBlocked: false,
      isTenantOwner: false
    })
    return await new UserBuilder(newUser).build()
  }

  async createPlayer() {
    const newUser = UserFactory.create({
      id: null,
      nickname: this.generatePlayerNickname(),
      avatarUrlOrPath: null,
      role: UserRoleTypeEnum.PLAYER,
      tenantId: null,
      isBlocked: false
    })
    newUser.apply(new PlayerCreatedEvent(newUser.id.value))
    return await new UserBuilder(newUser).build()
  }

  private generatePlayerNickname() {
    return '雷雳选手' + Math.floor(Math.random() * 10000000)
  }

  private generateTenantAdminNickname() {
    return '雷雳主办方' + Math.floor(Math.random() * 10000000)
  }
}
