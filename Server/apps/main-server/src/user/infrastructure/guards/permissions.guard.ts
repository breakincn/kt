import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { PermissionService } from '../../application/service/permission.service'
import { PermissionCode } from '../../types/permission-code.enum'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { ANY_AUTHENTICATED_KEY } from '../decorators/allow-any-authenticated.decorator'
import { IS_PUBLIC_API } from '../decorators/is-public-api.decorator'
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator'
import { TENANT_OWNER_KEY } from '../decorators/require-tenant-owner.decorator'
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Request as ExpressRequest } from 'express'

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionService: PermissionService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()]

    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_API, targets)) {
      return true
    }

    const requiredPermissions = this.reflector.getAllAndOverride<PermissionCode[]>(PERMISSIONS_KEY, targets)
    const requireOwner = this.reflector.getAllAndOverride<boolean>(TENANT_OWNER_KEY, targets)
    const allowAnyAuthenticated = this.reflector.getAllAndOverride<boolean>(ANY_AUTHENTICATED_KEY, targets)

    const session = context.switchToHttp().getRequest<ExpressRequest>().session
    if (!session) {
      throw new NoPermissionToAccessResourceException()
    }

    // 裁判、签到员、选手等非租户管理员会话沿用 RolesGuard 的判定
    if (session.role !== UserRoleTypeEnum.TENANT_ADMIN) {
      return true
    }

    const resolved = await this.permissionService.resolve(session.userId)
    if (resolved.isOwner) {
      return true
    }

    // fail-closed：子账号访问未标注权限的路由一律拒绝
    if (!requiredPermissions && !requireOwner && !allowAnyAuthenticated) {
      throw new NoPermissionToAccessResourceException()
    }
    if (requireOwner) {
      throw new NoPermissionToAccessResourceException()
    }
    if (resolved.status !== 'active' || !resolved.subRole) {
      throw new NoPermissionToAccessResourceException()
    }
    if (allowAnyAuthenticated) {
      return true
    }

    const missing = (requiredPermissions ?? []).filter((code) => !resolved.permissions.includes(code))
    if (missing.length > 0) {
      throw new NoPermissionToAccessResourceException()
    }
    return true
  }
}
