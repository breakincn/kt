import { BoardDisplayService } from './application/service/board-display.service'
import { ScreenNotifyService } from './application/service/screen-notify.service'
import { ScreenService } from './application/service/screen.service'
import { BoardDisplayRepo } from './infrastructure/repo/board-display.repo'
import { BoardDisplayRepoImpl } from './infrastructure/repo/board-display.repo.impl'
import { ScreenNotifyRepo } from './infrastructure/repo/screen-notify.repo'
import { ScreenNotifyRepoImpl } from './infrastructure/repo/screen-notify.repo.impl'
import { ScreenRepo } from './infrastructure/repo/screen.repo'
import { ScreenRepoImpl } from './infrastructure/repo/screen.repo.impl'
import { ScreenController } from './presentation/controller/screen.controller'
import { Global, Module } from '@nestjs/common'

@Global()
@Module({
  providers: [
    ScreenService,
    BoardDisplayService,
    ScreenNotifyService,
    { provide: ScreenRepo, useClass: ScreenRepoImpl },
    { provide: BoardDisplayRepo, useClass: BoardDisplayRepoImpl },
    { provide: ScreenNotifyRepo, useClass: ScreenNotifyRepoImpl }
  ],
  controllers: [ScreenController],
  exports: [ScreenService, BoardDisplayService, ScreenNotifyService]
})
export class ScreenModule {}
