import { Controller } from '@nestjs/common'
import { EventPattern } from '@nestjs/microservices'

@Controller()
export class SocketEventHandler {
  @EventPattern('boardConnected')
  async handleBoardConnected(data: { boardId: string; matchId: string }) {
    console.log(data)
  }
}
