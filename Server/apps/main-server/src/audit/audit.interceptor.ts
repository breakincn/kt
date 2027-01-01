import { BusinessException } from '../shared/exception/business.exception'
import { ANY_AUTHENTICATED_KEY } from '../user/infrastructure/decorators/allow-any-authenticated.decorator'
import { IS_PUBLIC_API } from '../user/infrastructure/decorators/is-public-api.decorator'
import { PERMISSIONS_KEY } from '../user/infrastructure/decorators/require-permissions.decorator'
import { ROLES_KEY } from '../user/infrastructure/decorators/require-roles.decorator'
import { TENANT_OWNER_KEY } from '../user/infrastructure/decorators/require-tenant-owner.decorator'
import { PermissionCode } from '../user/types/permission-code.enum'
import { UserRoleTypeEnum } from '../user/types/user-role-type.enum'
import { AuditWriter, sanitizeAuditPayload } from './audit-writer.service'
import { CallHandler, ExecutionContext, HttpException, Injectable, NestInterceptor } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Request as ExpressRequest, Response as ExpressResponse } from 'express'
import { Observable, tap } from 'rxjs'

const READ_ONLY_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly auditWriter: AuditWriter
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle()
    }
    const request = context.switchToHttp().getRequest<ExpressRequest>()
    if (READ_ONLY_METHODS.has(request.method)) {
      return next.handle()
    }

    const targets = [context.getHandler(), context.getClass()]
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_API, targets)) {
      return next.handle()
    }

    const session = request.session
    if (!session?.tenantId) {
      return next.handle()
    }

    const action = this.resolveAction(targets)
    const response = context.switchToHttp().getResponse<ExpressResponse>()

    return next.handle().pipe(
      tap({
        next: () => void this.record(request, response, action),
        error: (error: unknown) => void this.record(request, response, action, error)
      })
    )
  }

  private resolveAction(targets: Function[]): string {
    const permissions = this.reflector.getAllAndOverride<PermissionCode[]>(PERMISSIONS_KEY, targets)
    if (permissions?.length) {
      return permissions.join(',')
    }
    if (this.reflector.getAllAndOverride<boolean>(TENANT_OWNER_KEY, targets)) {
      return 'owner'
    }
    if (this.reflector.getAllAndOverride<boolean>(ANY_AUTHENTICATED_KEY, targets)) {
      return 'account'
    }
    const roles = this.reflector.getAllAndOverride<UserRoleTypeEnum[]>(ROLES_KEY, targets)
    return roles?.length ? `role:${roles.join(',')}` : 'unmarked'
  }

  private record(
    request: ExpressRequest,
    response: ExpressResponse,
    action: string,
    error?: unknown
  ): Promise<void> {
    const session = request.session
    const path = request.originalUrl || request.url
    const segments = request.path.split('/').filter(Boolean)
    const entityType = segments[0] === 'v1' ? (segments[1] ?? null) : (segments[0] ?? null)
    const entityId = Object.values(request.params ?? {})[0] ?? null

    return this.auditWriter.write({
      tenantId: session.tenantId!,
      actorUserId: session.userId,
      action,
      entityType,
      entityId: typeof entityId === 'string' ? entityId : null,
      method: request.method,
      path,
      statusCode: this.resolveStatusCode(response, error),
      payload: (sanitizeAuditPayload(request.body) as Record<string, unknown>) ?? null,
      ip: request.ip ?? null
    })
  }

  private resolveStatusCode(response: ExpressResponse, error?: unknown): number {
    if (!error) {
      return response.statusCode
    }
    if (error instanceof BusinessException) {
      return error.statusCode
    }
    if (error instanceof HttpException) {
      return error.getStatus()
    }
    return 500
  }
}
