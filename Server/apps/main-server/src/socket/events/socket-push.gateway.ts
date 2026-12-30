import { Board } from '../../battle/domain/model/arena/board.entity'
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets'
import { Server } from 'socket.io'

@WebSocketGateway()
export class SocketPushGateway {
  @WebSocketServer()
  server: Server

  public async sendBoardUpdate() {
    const type = 'boardUpdate'
    const data = { name: 'test message' }
    const room = `match_01HV46JRZBXBK2T5WB5PANJ639_boards`
    this.server.of('boards').to(room).emit(type, data)
  }

  public async deleteActiveBoardSocket(_board: Board) {
    // const room = `match_${board.matchId.value}_boards`
    // this.server.in(room).disconnectSockets()
  }
}
