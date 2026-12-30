import { BoardGateway } from './board.gateway'
import { Service } from './service'
import { Module } from '@nestjs/common'
import { ClientProxyFactory, Transport } from '@nestjs/microservices'
import { ConfigService } from '@thunderbolt-breaking/config'

@Module({
  providers: [
    BoardGateway,
    Service,
    {
      provide: 'socketService',
      useFactory: (configService: ConfigService) => {
        const { host, port } = configService.get('remoteServer')
        console.log(host, port)
        return ClientProxyFactory.create({ transport: Transport.TCP, options: { host, port } })
      },
      inject: [ConfigService]
    }
  ]
})
export class EventsModule {}
