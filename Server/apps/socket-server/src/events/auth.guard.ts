import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common'
import { Socket } from 'socket.io'

@Injectable()
export class AuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const wsContext = context.switchToWs().getClient<Socket>()
    console.log(wsContext.handshake)
    return false
  }
}
