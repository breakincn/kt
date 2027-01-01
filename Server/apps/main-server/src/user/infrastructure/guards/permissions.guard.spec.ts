import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { PermissionService, ResolvedPermission } from '../../application/service/permission.service'
import { PermissionCode } from '../../types/permission-code.enum'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { ANY_AUTHENTICATED_KEY } from '../decorators/allow-any-authenticated.decorator'
import { IS_PUBLIC_API } from '../decorators/is-public-api.decorator'
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator'
import { TENANT_OWNER_KEY } from '../decorators/require-tenant-owner.decorator'
import { PermissionsGuard } from './permissions.guard'
import { ExecutionContext } from '@nestjs/common'
import { Reflector } from '@nestjs/core'

type Meta = Record<string, unknown>

const tenantAdminSession = {
  userId: 'user-1',
  role: UserRoleTypeEnum.TENANT_ADMIN,
  tenantId: 'tenant-1',
  platform: 'mobileApp',
  generatedAt: 0
}

const judgeSession = { ...tenantAdminSession, role: UserRoleTypeEnum.JUDGE }
const checkInSession = { ...tenantAdminSession, role: UserRoleTypeEnum.CHECK_IN }

function createContext(handlerMeta: Meta, classMeta: Meta, session: unknown): ExecutionContext {
  const handler = function handler() {}
  const controller = class Controller {}
  for (const [key, value] of Object.entries(handlerMeta)) {
    Reflect.defineMetadata(key, value, handler)
  }
  for (const [key, value] of Object.entries(classMeta)) {
    Reflect.defineMetadata(key, value, controller)
  }
  return {
    getHandler: () => handler,
    getClass: () => controller,
    switchToHttp: () => ({ getRequest: () => ({ session }) })
  } as unknown as ExecutionContext
}

function createGuard(resolved: Partial<ResolvedPermission>) {
  const permissionService = {
    resolve: jest.fn().mockResolvedValue({
      isOwner: false,
      subRole: null,
      status: null,
      permissions: [],
      ...resolved
    })
  } as unknown as PermissionService
  return new PermissionsGuard(new Reflector(), permissionService)
}

const deny = NoPermissionToAccessResourceException

describe('PermissionsGuard', () => {
  it('公开接口直接放行，即使没有 session', async () => {
    const guard = createGuard({})
    const context = createContext({ [IS_PUBLIC_API]: true }, {}, undefined)
    await expect(guard.canActivate(context)).resolves.toBe(true)
  })

  it('非公开接口缺少 session 时拒绝', async () => {
    const guard = createGuard({})
    const context = createContext({ [PERMISSIONS_KEY]: [PermissionCode.SEASON_WRITE] }, {}, undefined)
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(deny)
  })

  it('非租户管理员角色沿用 RolesGuard，权限码不介入', async () => {
    const guard = createGuard({})
    const context = createContext(
      { [PERMISSIONS_KEY]: [PermissionCode.APPLICATION_CHECKIN] },
      {},
      checkInSession
    )
    await expect(guard.canActivate(context)).resolves.toBe(true)
  })

  it('裁判角色同样不受权限码影响', async () => {
    const guard = createGuard({})
    const context = createContext({ [PERMISSIONS_KEY]: [PermissionCode.SEASON_WRITE] }, {}, judgeSession)
    await expect(guard.canActivate(context)).resolves.toBe(true)
  })

  it('主账号全权放行', async () => {
    const guard = createGuard({ isOwner: true })
    const context = createContext({ [TENANT_OWNER_KEY]: true }, {}, tenantAdminSession)
    await expect(guard.canActivate(context)).resolves.toBe(true)
  })

  it('子账号访问未标注权限的路由一律拒绝', async () => {
    const guard = createGuard({ subRole: 'eventOps' as any, status: 'active', permissions: [] })
    const context = createContext({}, {}, tenantAdminSession)
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(deny)
  })

  it('子账号不能访问主账号专属路由', async () => {
    const guard = createGuard({ subRole: 'eventOps' as any, status: 'active', permissions: [] })
    const context = createContext({ [TENANT_OWNER_KEY]: true }, {}, tenantAdminSession)
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(deny)
  })

  it('子账号查不到记录时拒绝', async () => {
    const guard = createGuard({})
    const context = createContext({ [PERMISSIONS_KEY]: [PermissionCode.SEASON_READ] }, {}, tenantAdminSession)
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(deny)
  })

  it('已停用的子账号在任何路由都被拒绝', async () => {
    const guard = createGuard({
      subRole: 'eventOps' as any,
      status: 'disabled',
      permissions: [PermissionCode.SEASON_READ]
    })
    const context = createContext({ [ANY_AUTHENTICATED_KEY]: true }, {}, tenantAdminSession)
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(deny)
  })

  it('子账号可访问登录态通用接口', async () => {
    const guard = createGuard({ subRole: 'viewer' as any, status: 'active', permissions: [] })
    const context = createContext({ [ANY_AUTHENTICATED_KEY]: true }, {}, tenantAdminSession)
    await expect(guard.canActivate(context)).resolves.toBe(true)
  })

  it('子账号权限码齐全时放行', async () => {
    const guard = createGuard({
      subRole: 'eventOps' as any,
      status: 'active',
      permissions: [PermissionCode.SEASON_WRITE, PermissionCode.SEASON_READ]
    })
    const context = createContext({ [PERMISSIONS_KEY]: [PermissionCode.SEASON_WRITE] }, {}, tenantAdminSession)
    await expect(guard.canActivate(context)).resolves.toBe(true)
  })

  it('子账号缺少任一权限码时拒绝', async () => {
    const guard = createGuard({
      subRole: 'viewer' as any,
      status: 'active',
      permissions: [PermissionCode.SEASON_READ]
    })
    const context = createContext(
      { [PERMISSIONS_KEY]: [PermissionCode.SEASON_READ, PermissionCode.SEASON_WRITE] },
      {},
      tenantAdminSession
    )
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(deny)
  })

  it('类级元数据对方法生效', async () => {
    const guard = createGuard({ subRole: 'eventOps' as any, status: 'active', permissions: [] })
    const context = createContext({}, { [TENANT_OWNER_KEY]: true }, tenantAdminSession)
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(deny)
  })
})
