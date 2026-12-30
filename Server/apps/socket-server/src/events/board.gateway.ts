import { Service } from './service'
import { Inject } from '@nestjs/common'
import { ClientProxy } from '@nestjs/microservices'
import { SubscribeMessage, WebSocketGateway, WebSocketServer, WsException } from '@nestjs/websockets'
import { Server, Socket } from 'socket.io'

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/boards'
})
export class BoardGateway {
  @WebSocketServer()
  server: Server

  constructor(
    private readonly service: Service,
    @Inject('socketService') private client: ClientProxy
  ) {}

  @SubscribeMessage('connection')
  public async handleConnection(_client: Socket) {
    console.log('connected', _client.id, _client.handshake.auth)
  }

  @SubscribeMessage('join')
  public async join(client: Socket) {
    try {
      console.log(client.handshake.auth)
      const matchId = client.handshake.auth.matchId as string
      const match = await this.service.getMatchById(matchId)
      if (!match) throw new WsException('match not found')
      const arena = await this.service.getArenaByMatchId(matchId)
      if (!arena) throw new WsException('arena not found')
      const code = client.handshake.auth.code as string
      const board = await this.service.getBoardByCodeAndArenaId(code, arena.id)
      if (!board) throw new WsException('board not found')
      client.data.identifier = { type: 'board', id: board.id }
      const boardRoom = `match_${matchId}_board_${board.id}`
      client.join(boardRoom)
      const boardsRoom = `match_${matchId}_boards`
      client.join(boardsRoom)
      const message = { boardId: board.id, matchId: matchId }
      console.log(message)
      this.client.emit('boardConnected', message)
    } catch (error) {
      console.log(error)
      client.disconnect()
      throw new WsException('can not join to board room')
    }
  }
}
