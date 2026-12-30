import { CACHE_MANAGER } from '@nestjs/cache-manager'
import { Inject, Injectable } from '@nestjs/common'
import { Cache } from 'cache-manager'
import { RedisStore } from 'cache-manager-ioredis-yet'
import * as crypto from 'crypto'

const defaultSessionTTL = 1000 * 10 * 10 // 10 seconds

@Injectable()
export class RefreshTokenCache {
  constructor(@Inject(CACHE_MANAGER) private readonly cacheManager: Cache<RedisStore>) {}

  async set(accessToken: string): Promise<void> {
    await this.cacheManager.set(this.prefixedKey(accessToken), accessToken, defaultSessionTTL)
  }

  private prefixedKey(accessToken: string): string {
    const md5 = crypto.createHash('md5')
    const md5Key = md5.update(accessToken).digest('hex')
    return `refreshTokens:${md5Key}`.trim()
  }

  public async exists(accessToken: string): Promise<boolean> {
    const result = await this.cacheManager.get<string>(this.prefixedKey(accessToken))
    return result !== undefined && result !== null
  }

  public async expire(accessToken: string): Promise<void> {
    // 兼容内存与 Redis：取出原值后用同样的值续期
    const current = await this.cacheManager.get<string>(this.prefixedKey(accessToken))
    if (current === undefined || current === null) return
    await this.cacheManager.set(this.prefixedKey(accessToken), current, defaultSessionTTL)
  }

  public async del(accessToken: string): Promise<void> {
    await this.cacheManager.del(this.prefixedKey(accessToken))
  }
}
