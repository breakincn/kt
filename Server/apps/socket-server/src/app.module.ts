import { EventsModule } from './events/events.module'
import { ClsPluginTransactional } from '@nestjs-cls/transactional'
import { TransactionalAdapterKysely } from '@nestjs-cls/transactional-adapter-kysely'
import { CACHE_MANAGER, CacheModule } from '@nestjs/cache-manager'
import { Logger, Module, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common'
import { ModuleRef } from '@nestjs/core'
import { ConfigModule, ConfigService } from '@thunderbolt-breaking/config'
import { Cache } from 'cache-manager'
import { RedisStore, redisStore } from 'cache-manager-ioredis-yet'
import dayjs from 'dayjs'
import advancedFormat from 'dayjs/plugin/advancedFormat'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import { RedisOptions } from 'ioredis'
import { MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import { ClsModule, ClsServiceManager } from 'nestjs-cls'
import { KYSELY_MODULE_CONNECTION_TOKEN, KyselyModule } from 'nestjs-kysely'
import { join } from 'path'

const businessModules = [EventsModule]

@Module({
  imports: [
    ConfigModule.forRoot({
      configPath: join(__dirname, '../assets/configs', `${process.env.NODE_ENV ?? 'development'}.config.toml`)
    }),

    CacheModule.registerAsync<RedisOptions>({
      isGlobal: true,
      useFactory: async (configService: ConfigService) => ({
        store: redisStore,
        host: configService.get('cache.redis.host'),
        port: configService.get('cache.redis.port'),
        username: configService.get('cache.redis.username'),
        password: configService.get('cache.redis.password'),
        db: configService.get('cache.redis.db'),
        keyPrefix: configService.get('cache.redis.keyPrefix')
      }),
      inject: [ConfigService]
    }),

    KyselyModule.forRootAsync({
      useFactory: async (configService: ConfigService) => {
        return {
          dialect: new MysqlDialect({
            pool: createPool({
              host: configService.get('db.mysql.host'),
              port: configService.get('db.mysql.port'),
              user: configService.get('db.mysql.user'),
              password: configService.get('db.mysql.password'),
              database: configService.get('db.mysql.database')
            })
          }),
          log: (event) => {
            const logLevel = configService.get('log.level')
            const cls = ClsServiceManager.getClsService()
            const requestId = cls.getId()
            const logger = new Logger(`${requestId} SQL`)
            if (logLevel === 'debug' || logLevel === 'verbose') {
              if (event.level === 'query') {
                const sql = event.query.sql
                const params = event.query.parameters
                const msg = sql === 'begin' ? 'start transaction' : sql === 'commit' ? 'end transaction' : sql
                if (params.length === 0) {
                  logger.debug(msg)
                } else {
                  logger.debug(`${sql} - params: ${JSON.stringify(params)}`)
                }
              }
              if (event.level === 'error') {
                logger.error(event.error)
              }
            }
          }
        }
      },
      inject: [ConfigService]
    }),

    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: false,
        generateId: true
      },
      plugins: [
        new ClsPluginTransactional({
          imports: [KyselyModule],
          adapter: new TransactionalAdapterKysely({
            kyselyInstanceToken: KYSELY_MODULE_CONNECTION_TOKEN
          })
        })
      ]
    }),

    ...businessModules
  ]
})
export class AppModule implements OnApplicationShutdown, OnApplicationBootstrap {
  private moduleRef: ModuleRef

  constructor(moduleRef: ModuleRef) {
    this.moduleRef = moduleRef
  }

  onApplicationBootstrap() {
    dayjs.extend(advancedFormat)
    dayjs.extend(customParseFormat)
  }

  async onApplicationShutdown() {
    const cacheManager = this.moduleRef.get<string, Cache<RedisStore>>(CACHE_MANAGER, {
      strict: false
    })
    await cacheManager.store.client.quit()
  }
}
