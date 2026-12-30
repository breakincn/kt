import { SocketPushGateway } from './events/socket-push.gateway'
import { Global, Module } from '@nestjs/common'

@Global()
@Module({
  providers: [SocketPushGateway],
  exports: [SocketPushGateway]
})
export class SocketModule {}
