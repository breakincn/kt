import { BusinessErrorcode } from '../../../shared/exception/business-error-code'
import { BusinessException } from '../../../shared/exception/business.exception'
import { SessionCache } from '../../infrastructure/cache/session-cache'
import { Session } from '../../types/payload'
import { HttpStatus, Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'

@Injectable()
export class AccessTokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly sessionCache: SessionCache
  ) {}

  async tokenToSession(token: string): Promise<Session> {
    return await this.jwtService.verifyAsync<Session>(token)
  }

  async deleteFromCache(session: Session) {
    const key = this.sessionKey(session)
    await this.sessionCache.del(key)
  }

  async getFromCache(session: Session) {
    const key = this.sessionKey(session)
    const accessToken = await this.sessionCache.get(key)
    if (!accessToken) {
      throw new BusinessException({
        code: BusinessErrorcode.OLD_EXISTS_IN_CACHE_BUT_NEW_DOES_NOT,
        messageKey: 'error.REFRESH_TOKEN_INVALID',
        statusCode: HttpStatus.BAD_REQUEST
      })
    }
    return accessToken
  }

  async cache(session: Session) {
    const key = this.sessionKey(session)
    const token = this.sessionToToken(session)
    await this.sessionCache.set(key, token)
    return token
  }

  private sessionKey(session: Session) {
    return this.sessionCache.generateKeyFrom(session)
  }

  private sessionToToken(session: Session) {
    return this.jwtService.sign(session)
  }
}
