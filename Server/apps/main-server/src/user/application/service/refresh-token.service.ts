import { BusinessErrorcode } from '../../../shared/exception/business-error-code'
import { BusinessException } from '../../../shared/exception/business.exception'
import { RefreshTokenFactory } from '../../domain/factory/refresh-token.factory'
import { RefreshTokenRepo } from '../../domain/port/refresh-token.repo'
import { RefreshTokenCache } from '../../infrastructure/cache/refresh-token-cache'
import { Session } from '../../types/payload'
import { Transactional } from '@nestjs-cls/transactional'
import { HttpStatus, Inject, Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'

@Injectable()
export class RefreshTokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly refreshTokenCache: RefreshTokenCache,
    @Inject(RefreshTokenRepo) private readonly refreshTokenRepo: RefreshTokenRepo,
    private readonly refreshTokenFactory: RefreshTokenFactory
  ) {}

  generateToken(session: Session) {
    return this.jwtService.sign(session)
  }

  @Transactional()
  async save(session: Session) {
    const token = this.generateToken(session)
    const { userId, platform } = session
    const refreshToken = await this.refreshTokenFactory.create({ token, platform, userId })
    await this.refreshTokenRepo.save(refreshToken)
  }

  @Transactional()
  async delete(session: Session) {
    const token = this.generateToken(session)
    const { platform, userId } = session
    const refreshToken = await this.refreshTokenFactory.create({ token, platform, userId })
    await this.refreshTokenRepo.delete(refreshToken)
  }

  @Transactional()
  async verify(session: Session) {
    const token = this.generateToken(session)
    const { platform, userId } = session
    const refreshToken = await this.refreshTokenRepo.getRefreshTokenBy(userId, platform, token)
    if (!refreshToken) {
      throw new BusinessException({
        code: BusinessErrorcode.REFRESH_TOKEN_VERIFICATION_ERROR,
        messageKey: 'error.REFRESH_TOKEN_INVALID',
        statusCode: HttpStatus.BAD_REQUEST
      })
    }
  }

  async cache(token: string) {
    await this.refreshTokenCache.set(token)
  }

  async isCached(token: string) {
    const isTokenExists = await this.refreshTokenCache.exists(token)
    return isTokenExists
  }

  async deleteFromCache(token: string) {
    await this.refreshTokenCache.del(token)
  }
}
