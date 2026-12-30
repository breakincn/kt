import { SubscribeMessage, WebSocketGateway, WebSocketServer, WsException } from '@nestjs/websockets'
import { Server, Socket } from 'socket.io'

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/judges'
})
export class JudgeGateway {
  @WebSocketServer()
  server: Server

  constructor() {}

  @SubscribeMessage('connection')
  public async handleConnection(_client: Socket) {}

  @SubscribeMessage('join')
  public async join(client: Socket) {
    try {
      console.log(client)
    } catch (error) {
      throw new WsException('can not join to board room')
    }
  }
}
