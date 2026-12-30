import { PlatformType } from '../../types/payload'
import { RefreshToken } from '../model/refresh-token.entity'

export const RefreshTokenRepo = Symbol('RefreshTokenRepo')

export interface RefreshTokenRepo {
  save(refreshToken: RefreshToken): Promise<void>
  delete(refreshToken: RefreshToken): Promise<void>
  getRefreshTokenBy(
    userId: string,
    platform: PlatformType,
    token?: string
  ): Promise<RefreshToken | undefined>
}
