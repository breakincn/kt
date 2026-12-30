import { Session } from '../../types/payload'
import { CACHE_MANAGER } from '@nestjs/cache-manager'
import { Inject, Injectable } from '@nestjs/common'
import { Cache } from 'cache-manager'
import { RedisStore } from 'cache-manager-ioredis-yet'

const defaultSessionTTL = 1000 * 60 * 60 * 24 * 10 // 10 days

@Injectable()
export class SessionCache {
  constructor(@Inject(CACHE_MANAGER) private readonly cacheManager: Cache<RedisStore>) {}

  generateKeyFrom(payload: Session): string {
    return `${payload.role}:${payload.platform}${payload.tenantId ? `:${payload.tenantId}` : ''}:${payload.userId}`
  }

  async get(key: string): Promise<string | null> {
    const result = await this.cacheManager.get<string>(this.prefixedKey(key))
    return result ?? null
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    await this.cacheManager.set(this.prefixedKey(key), value, ttl ?? defaultSessionTTL)
  }

  private prefixedKey(key: string): string {
    return `sessions:${key}`.trim()
  }

  public async exists(key: string): Promise<boolean> {
    const result = await this.cacheManager.get<string>(this.prefixedKey(key))
    return result !== undefined && result !== null
  }

  public async expire(key: string): Promise<void> {
    // 兼容内存与 Redis：取出原值后用同样的值续期
    const current = await this.cacheManager.get<string>(this.prefixedKey(key))
    if (current === undefined || current === null) return
    await this.cacheManager.set(this.prefixedKey(key), current, defaultSessionTTL)
  }

  public async del(key: string): Promise<void> {
    await this.cacheManager.del(this.prefixedKey(key))
  }
}
