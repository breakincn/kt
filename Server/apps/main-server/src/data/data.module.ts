import { BattleModule } from '../battle/battle.module'
import { ManageModule } from '../manage/manage.module'
import { ImportAthletesProcessor } from './presentation/controller/import-athletes.processor'
import { ImporterController } from './presentation/controller/importer.controller'
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter'
import { BullBoardModule } from '@bull-board/nestjs'
import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'

@Module({
  imports: [
    ManageModule,
    BattleModule,

    BullModule.registerQueue({
      name: 'import_excel_queue'
    }),

    BullBoardModule.forFeature({
      name: 'import_excel_queue',
      adapter: BullMQAdapter
    })
  ],
  providers: [ImportAthletesProcessor],
  controllers: [ImporterController],
  exports: []
})
export class DataModule {}
