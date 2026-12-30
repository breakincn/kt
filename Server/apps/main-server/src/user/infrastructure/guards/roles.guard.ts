import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { ROLES_KEY } from '../decorators/require-roles.decorator'
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Request as ExpressRequest } from 'express'

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRoleTypeEnum[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ])
    if (!requiredRoles) {
      return true
    }
    const { session } = context.switchToHttp().getRequest<ExpressRequest>()
    const isContain = requiredRoles.some((role) => {
      return session.role === role
    })
    return isContain
  }
}
