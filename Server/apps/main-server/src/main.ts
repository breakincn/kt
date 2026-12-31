import { AppModule } from './app.module'
import { ExceptionTranslatorFilter } from './shared/exception/exception-translator.filter'
import { isRedisEnabled } from './shared/config/redis-enabled.util'
import { Photo } from './shared/ddd/value-objects/photo.vo'
import { RedisStreamAdapter } from './socket/adapters/redis-stream.adapter'
import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common'
import { HttpAdapterHost, NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { ConfigService } from '@thunderbolt-breaking/config'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    cors: true,
    autoFlushLogs: true,
    forceCloseConnections: true
  })

  app.enableShutdownHooks()

  const configService = app.get(ConfigService)

  // 图片地址补全：Web 后台上传的历史路径要指向当前环境的对象存储域名，而不是写死的测试桶
  Photo.webAdminHost = ((configService.get('cos.publicBaseUrl') as string) || '').replace(/\/+$/, '')

  // 未配置 Redis 时使用 Socket.IO 默认内存适配器（单实例够用）
  if (isRedisEnabled()) {
    const redisConfig = configService.get('cache.redis') || {}
    const redisStreamAdapter = new RedisStreamAdapter(app, {
      host: redisConfig.host,
      port: Number(redisConfig.port) || 6379,
      username: redisConfig.username,
      password: redisConfig.password,
      db: Number(redisConfig.db) || 0
    })
    await redisStreamAdapter.connectToRedis()
    app.useWebSocketAdapter(redisStreamAdapter)
  }

  const { level } = configService.get('log')
  app.useLogger([level])

  app.setGlobalPrefix('api')
  app.enableVersioning({ type: VersioningType.URI })

  setupSwagger(app, configService)

  app.useGlobalPipes(new ValidationPipe({ transform: true }))

  const { httpAdapter } = app.get(HttpAdapterHost)
  app.useGlobalFilters(new ExceptionTranslatorFilter(httpAdapter))

  const { host, port, socketPort } = configService.get('server')

  app.connectMicroservice({
    transport: 'tcp',
    options: {
      host,
      port: socketPort
    }
  })

  await app.startAllMicroservices()
  // 云托管/容器平台通常通过 PORT 环境变量指定监听端口
  await app.listen(Number(process.env.PORT) || port, host)
}

bootstrap()

function setupSwagger(app: INestApplication, configService: ConfigService) {
  const { expose } = configService.get('swagger')
  if (expose) {
    const appVersion = configService.get('APP_VERSION')
    const config = new DocumentBuilder()
      .setTitle('THUNDERBOLT BREAKING API')
      .setDescription('Thunderbolt Breaking Match Management System API')
      .setVersion(appVersion)
      .addBearerAuth()
      .addGlobalParameters({
        in: 'header',
        required: false,
        name: 'Accept-Language',
        description: 'Language for the response: zh, en',
        examples: {
          zh: {
            summary: '中文',
            description: '返回基础语言为中文',
            value: 'zh'
          },
          en: {
            summary: 'english',
            description: 'Return base language as English',
            value: 'en'
          }
        }
      })
      .build()
    const document = SwaggerModule.createDocument(app, config)
    SwaggerModule.setup('api', app, document, { swaggerOptions: { filter: true } })
  }
}
