import { RedisIoAdapter } from './adapters/redis-stream.adapter'
import { AppModule } from './app.module'
import { NestFactory } from '@nestjs/core'
import { ConfigService } from '@thunderbolt-breaking/config'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  // Uncomment these lines to use the Redis adapter:
  const redisStreamAdapter = new RedisIoAdapter(app)
  await redisStreamAdapter.connectToRedis()
  app.useWebSocketAdapter(redisStreamAdapter)

  const configService = app.get(ConfigService)
  const { host, port } = configService.get('server')

  await app.listen(port, host)
  console.log(`Application is running on: ${await app.getUrl()}`)
}
bootstrap()
