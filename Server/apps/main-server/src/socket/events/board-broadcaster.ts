import { boardRoom, boardsRoom } from '../board-room'
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets'
import { Server } from 'socket.io'

export interface DisplayChangedPayload {
  boardId: string
  category: string
  kind: string
  params: Record<string, unknown>
  revision: number
  at: string
}

export interface ContentUpdatedPayload {
  matchId: string
  kind: string
  scope?: string
  at: string
}

// 只发通知、不发数据：客户端收到后调公开 REST 重拉，天然幂等，重连补齐不依赖 socket 会话状态
@WebSocketGateway()
export class BoardBroadcaster {
  @WebSocketServer()
  server: Server

  public emitDisplayChanged(matchId: string, payload: DisplayChangedPayload) {
    this.server.of('/boards').to(boardRoom(matchId, payload.boardId)).emit('display:changed', payload)
  }

  public emitContentUpdated(matchId: string, payload: Omit<ContentUpdatedPayload, 'matchId' | 'at'>) {
    const data: ContentUpdatedPayload = { matchId, at: new Date().toISOString(), ...payload }
    this.server.of('/boards').to(boardsRoom(matchId)).emit('content:updated', data)
  }

  public resetBoard(matchId: string, boardId: string) {
    const namespace = this.server.of('/boards')
    const room = boardRoom(matchId, boardId)
    namespace.to(room).emit('board:reset', { boardId, at: new Date().toISOString() })
    namespace.in(room).disconnectSockets()
  }
}
