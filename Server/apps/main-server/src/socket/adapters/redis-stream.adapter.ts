import { IoAdapter } from '@nestjs/platform-socket.io'
import { createAdapter } from '@socket.io/redis-streams-adapter'
import { INestApplicationContext } from '@nestjs/common'
import { Redis, RedisOptions as IORedisOptions } from 'ioredis'
import { ServerOptions } from 'socket.io'

export interface RedisStreamAdapterOptions {
  host?: string
  port?: number
  username?: string
  password?: string
  db?: number
}

export class RedisStreamAdapter extends IoAdapter {
  private adapterConstructor: ReturnType<typeof createAdapter>

  constructor(
    app: INestApplicationContext,
    private readonly redisOptions: RedisStreamAdapterOptions = {}
  ) {
    super(app)
  }

  async connectToRedis(): Promise<void> {
    const options: IORedisOptions = {
      host: this.redisOptions.host || process.env.REDIS_HOST || '127.0.0.1',
      port: Number(this.redisOptions.port || process.env.REDIS_PORT || 6379),
      db: Number(this.redisOptions.db !== undefined ? this.redisOptions.db : process.env.REDIS_DB || 0),
      maxRetriesPerRequest: null
    }
    const username = this.redisOptions.username || process.env.REDIS_USERNAME
    const password = this.redisOptions.password || process.env.REDIS_PASSWORD
    if (username) options.username = username
    if (password) options.password = password
    const redisClient = new Redis(options)

    this.adapterConstructor = createAdapter(redisClient)
  }

  createIOServer(port: number, options?: ServerOptions): any {
    const server = super.createIOServer(port, options)
    server.adapter(this.adapterConstructor)
    return server
  }
}
