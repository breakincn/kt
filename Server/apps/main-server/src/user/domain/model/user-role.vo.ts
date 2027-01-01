import { ValueObject } from '../../../shared/ddd/value-object'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'

export class UserRole extends ValueObject {
  private _name: UserRoleTypeEnum

  constructor(name: string) {
    switch (name) {
      case UserRoleTypeEnum.ADMIN:
        super()
        this._name = UserRoleTypeEnum.ADMIN
        break
      case UserRoleTypeEnum.JUDGE:
        super()
        this._name = UserRoleTypeEnum.JUDGE
        break
      case UserRoleTypeEnum.HEAD_JUDGE:
        super()
        this._name = UserRoleTypeEnum.HEAD_JUDGE
        break
      case UserRoleTypeEnum.CHAIR:
        super()
        this._name = UserRoleTypeEnum.CHAIR
        break
      case UserRoleTypeEnum.PLAYER:
        super()
        this._name = UserRoleTypeEnum.PLAYER
        break
      case UserRoleTypeEnum.TENANT_ADMIN:
        super()
        this._name = UserRoleTypeEnum.TENANT_ADMIN
        break
      case UserRoleTypeEnum.CHECK_IN:
        super()
        this._name = UserRoleTypeEnum.CHECK_IN
        break
      case UserRoleTypeEnum.CALL_ROOM:
        super()
        this._name = UserRoleTypeEnum.CALL_ROOM
        break
      default:
        throw new Error('Invalid role')
    }
  }

  get name(): UserRoleTypeEnum {
    return this._name
  }
}
