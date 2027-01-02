import { boardRoom, boardsRoom } from '../board-room'
import { BoardSocketService } from '../service/board-socket.service'
import { Logger } from '@nestjs/common'
import { OnGatewayConnection, WebSocketGateway } from '@nestjs/websockets'
import { Socket } from 'socket.io'

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/boards'
})
export class BoardGateway implements OnGatewayConnection {
  private readonly logger = new Logger(BoardGateway.name)

  constructor(private readonly boardSocketService: BoardSocketService) {}

  public async handleConnection(client: Socket) {
    const matchId = client.handshake.auth?.matchId
    const code = client.handshake.auth?.code
    if (typeof matchId !== 'string' || typeof code !== 'string' || !matchId || !code) {
      client.disconnect()
      return
    }

    let board
    try {
      board = await this.boardSocketService.resolveBoard(matchId, code)
    } catch (error) {
      this.logger.error(`resolve board failed: ${(error as Error).message}`)
      client.disconnect()
      return
    }
    if (!board) {
      client.disconnect()
      return
    }

    client.data.board = board
    await client.join(boardRoom(board.matchId, board.boardId))
    await client.join(boardsRoom(board.matchId))
    client.emit('board:ready', { boardId: board.boardId, matchId: board.matchId })
  }
}
