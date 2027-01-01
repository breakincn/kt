import { UserRole } from './user-role.vo'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'

describe('UserRole', () => {
  it('覆盖枚举里的全部角色，包括 chair', () => {
    for (const role of Object.values(UserRoleTypeEnum)) {
      expect(new UserRole(role).name).toBe(role)
    }
  })

  it('未知角色抛错', () => {
    expect(() => new UserRole('unknownRole')).toThrow('Invalid role')
  })
})
