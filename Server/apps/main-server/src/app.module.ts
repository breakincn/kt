import { AuditModule } from './audit/audit.module'
import { BattleModule } from './battle/battle.module'
import { BullBoardAuthMiddleware } from './data/auth.middleware'
import { DataModule } from './data/data.module'
import { EnrollModule } from './enroll/enroll.module'
import { ManageModule } from './manage/manage.module'
import { OfficiatingModule } from './officiating/officiating.module'
import { QueryModule } from './query/query.module'
import { ScreenModule } from './screen/screen.module'
import { isRedisEnabled } from './shared/config/redis-enabled.util'
import { LoggerMiddleware } from './shared/middlewares/http-log.middleware'
import { SocketModule } from './socket/socket.module'
import { UploadModule } from './upload/upload.module'
import { UserModule } from './user/user.module'
import { ExpressAdapter } from '@bull-board/express'
import { BullBoardModule } from '@bull-board/nestjs'
import { ConfigModule, ConfigService } from '@kaitiao-breaking/config'
import { ClsPluginTransactional } from '@nestjs-cls/transactional'
import { TransactionalAdapterKysely } from '@nestjs-cls/transactional-adapter-kysely'
import { BullModule } from '@nestjs/bullmq'
import { CACHE_MANAGER, CacheModule } from '@nestjs/cache-manager'
import { Logger, MiddlewareConsumer, Module, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common'
import { ModuleRef } from '@nestjs/core'
import { EventEmitterModule } from '@nestjs/event-emitter'
import { Cache } from 'cache-manager'
import { RedisStore, redisStore } from 'cache-manager-ioredis-yet'
import dayjs from 'dayjs'
import advancedFormat from 'dayjs/plugin/advancedFormat'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import { RedisOptions } from 'ioredis'
import { MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import { ClsMiddleware, ClsModule, ClsServiceManager } from 'nestjs-cls'
import { AcceptLanguageResolver, HeaderResolver, I18nModule, QueryResolver } from 'nestjs-i18n'
import { KYSELY_MODULE_CONNECTION_TOKEN, KyselyModule } from 'nestjs-kysely'
import { join, resolve } from 'path'

const redisEnabled = isRedisEnabled()

const businessModules: any[] = [
  QueryModule,
  UserModule,
  ManageModule,
  EnrollModule,
  BattleModule,
  OfficiatingModule,
  UploadModule,
  AuditModule,
  ScreenModule
]
// 运动员 Excel 导入依赖 BullMQ（Redis），内存模式下不挂载
if (redisEnabled) businessModules.push(DataModule)

@Module({
  imports: [
    SocketModule,

    EventEmitterModule.forRoot(),

    ConfigModule.forRoot({
      configPath: join(__dirname, '../assets/configs', `${process.env.NODE_ENV ?? 'development'}.config.toml`)
    }),

    ...(redisEnabled
      ? [
          BullBoardModule.forRoot({
            route: '/queues',
            adapter: ExpressAdapter
          }),

          BullModule.forRootAsync({
            useFactory: async (configService: ConfigService) => {
              const redis = configService.get('cache.redis') || {}
              return {
                connection: {
                  host: redis.host,
                  port: Number(redis.port) || 6379,
                  username: redis.username,
                  password: redis.password,
                  db: Number(redis.db) || 0
                }
              }
            },
            inject: [ConfigService]
          })
        ]
      : []),

    I18nModule.forRoot({
      fallbackLanguage: 'en',
      loaderOptions: {
        path: resolve(__dirname, '../assets/i18n'),
        includeSubfolders: true
      },
      resolvers: [AcceptLanguageResolver, new HeaderResolver(['x-custom-lang']), new QueryResolver(['lang', 'l'])]
    }),

    CacheModule.registerAsync<RedisOptions>({
      isGlobal: true,
      useFactory: async (configService: ConfigService) => {
        if (!redisEnabled) {
          // 内存模式：使用 cache-manager 默认内存存储（TTL 单位毫秒）
          return {
            ttl: 1000 * 60 * 60 * 24
          } as any
        }
        return {
          store: redisStore,
          host: configService.get('cache.redis.host'),
          port: configService.get('cache.redis.port'),
          username: configService.get('cache.redis.username'),
          password: configService.get('cache.redis.password'),
          db: configService.get('cache.redis.db'),
          keyPrefix: configService.get('cache.redis.keyPrefix')
        } as any
      },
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

  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(ClsMiddleware, LoggerMiddleware).forRoutes('')
    consumer.apply(BullBoardAuthMiddleware).forRoutes('queues')
  }

  onApplicationBootstrap() {
    dayjs.extend(advancedFormat)
    dayjs.extend(customParseFormat)
  }

  async onApplicationShutdown() {
    const cacheManager = this.moduleRef.get<string, Cache<RedisStore>>(CACHE_MANAGER, {
      strict: false
    })
    const client = (cacheManager.store as any)?.client
    if (client?.quit) {
      await client.quit()
    }
  }
}
