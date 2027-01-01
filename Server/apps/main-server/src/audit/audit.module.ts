import { AuditLogController } from './audit-log.controller'
import { AuditLogService } from './audit-log.service'
import { AuditInterceptor } from './audit.interceptor'
import { AuditWriter } from './audit-writer.service'
import { Module } from '@nestjs/common'
import { APP_INTERCEPTOR } from '@nestjs/core'

@Module({
  providers: [
    AuditWriter,
    AuditLogService,
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor }
  ],
  controllers: [AuditLogController]
})
export class AuditModule {}
