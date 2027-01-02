import { BoardBroadcaster } from './events/board-broadcaster'
import { BoardGateway } from './events/board.gateway'
import { BoardSocketService } from './service/board-socket.service'
import { Global, Module } from '@nestjs/common'

@Global()
@Module({
  providers: [BoardBroadcaster, BoardGateway, BoardSocketService],
  exports: [BoardBroadcaster, BoardSocketService]
})
export class SocketModule {}
