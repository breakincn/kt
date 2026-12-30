import { CosStorageService } from './application/service/cos-storage.service'
import { UploadController } from './presentation/controller/upload.controller'
import { Module } from '@nestjs/common'

@Module({
  controllers: [UploadController],
  providers: [CosStorageService],
  exports: [CosStorageService]
})
export class UploadModule {}
