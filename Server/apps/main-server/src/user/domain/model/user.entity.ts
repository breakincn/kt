import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { Avatar } from './avatar.vo'
import { Nickname } from './nickname.vo'
import { UserRole } from './user-role.vo'
import { AggregateRoot } from '@nestjs/cqrs'

export class User extends AggregateRoot {
  private readonly _id: ID
  private _nickname: Nickname | null
  private _avatar: Avatar | null
  private _role: UserRole
  private _tenantId: ID | null
  private _isBlocked: boolean
  private _isTenantOwner: boolean

  constructor(props: {
    id: ID
    nickname: Nickname | null
    avatar: Avatar | null
    role: UserRole
    tenantId: ID | null
    isBlocked: boolean
    isTenantOwner: boolean
  }) {
    super()
    this._id = props.id
    this._nickname = props.nickname
    this._avatar = props.avatar
    this._role = props.role
    this._tenantId = props.tenantId
    this._isBlocked = props.isBlocked
    this._isTenantOwner = props.isTenantOwner
  }

  get id() {
    return this._id
  }

  get nickname() {
    return this._nickname
  }

  get avatar() {
    return this._avatar
  }

  get role() {
    return this._role
  }

  get tenantId() {
    return this._tenantId
  }

  get isBlocked() {
    return this._isBlocked
  }

  get isTenantOwner() {
    return this._isTenantOwner
  }

  public setNickname(nickname: Nickname | null) {
    this._nickname = nickname
  }

  public setAvatar(avatar: Avatar | null) {
    this._avatar = avatar
  }

  public isRoleMatch(requiredRoles: UserRoleTypeEnum[]) {
    return requiredRoles.includes(this._role.name)
  }
}
