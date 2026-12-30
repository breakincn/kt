import { BusinessErrorcode } from '../../../shared/exception/business-error-code'
import { BusinessException } from '../../../shared/exception/business.exception'
import { Session } from '../../types/payload'
import { SessionCache } from '../cache/session-cache'
import { IS_PUBLIC_API } from '../decorators/is-public-api.decorator'
import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import { Request as ExpressRequest } from 'express'

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly jwtService: JwtService
  private readonly reflector: Reflector
  private readonly sessionCache: SessionCache
  // private readonly i18n: I18nService
  // private readonly logger: Logger

  constructor(
    jwtService: JwtService,
    reflector: Reflector,
    sessionCache: SessionCache
    // i18n: I18nService
  ) {
    this.jwtService = jwtService
    this.reflector = reflector
    // this.logger = new Logger(AuthGuard.name)
    this.sessionCache = sessionCache
    // this.i18n = i18n
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_API, [
      context.getHandler(),
      context.getClass()
    ])
    if (isPublic) {
      return true
    }

    const request = context.switchToHttp().getRequest<ExpressRequest>()
    const token = this.extractTokenFromHeader(request)
    if (!token) {
      throw new BusinessException({
        code: BusinessErrorcode.ACCESS_TOKEN_NOT_FOUND_IN_REQUEST_HEADER,
        messageKey: 'error.UNAUTHORIZED',
        statusCode: HttpStatus.NOT_FOUND
      })
    }
    try {
      const payload = await this.jwtService.verifyAsync<Session>(token)
      const sessionKey = this.sessionCache.generateKeyFrom(payload)
      const isKeyExists = await this.sessionCache.exists(sessionKey)
      const storedToken = await this.sessionCache.get(sessionKey)
      if (!isKeyExists || storedToken !== token) {
        throw new BusinessException({
          code: BusinessErrorcode.ACCESS_TOKEN_NOT_FOUND_IN_CACHE,
          messageKey: 'error.UNAUTHORIZED',
          statusCode: HttpStatus.FORBIDDEN
        })
      }
      await this.sessionCache.expire(sessionKey)
      request.session = payload
    } catch (error: any) {
      throw new BusinessException({
        code: BusinessErrorcode.ACCESS_TOKEN_PARSE_FAILED,
        messageKey: 'error.UNAUTHORIZED',
        statusCode: HttpStatus.FORBIDDEN
      })
    }
    return true
  }
  private extractTokenFromHeader(request: ExpressRequest): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? []
    return type === 'Bearer' ? token : undefined
  }
}
