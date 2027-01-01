import ID from '../shared/ddd/value-objects/identifier.vo'
import { DATABASE } from '../shared/schemas/kysely'
import { Inject, Injectable, Logger } from '@nestjs/common'
import { Kysely } from 'kysely'
import { KYSELY_MODULE_CONNECTION_TOKEN } from 'nestjs-kysely'

export type AuditRecordInput = {
  tenantId: string
  actorUserId: string
  action: string
  entityType: string | null
  entityId: string | null
  method: string
  path: string
  statusCode: number
  payload: Record<string, unknown> | null
  ip: string | null
}

const SENSITIVE_KEYS = new Set([
  'password',
  'oldpassword',
  'newpassword',
  'code',
  'token',
  'accesstoken',
  'refreshtoken',
  'sessionkey'
])

export function sanitizeAuditPayload(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeAuditPayload(item))
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      result[key] = SENSITIVE_KEYS.has(key.toLowerCase()) ? '***' : sanitizeAuditPayload(item)
    }
    return result
  }
  return value
}

@Injectable()
export class AuditWriter {
  private readonly logger = new Logger(AuditWriter.name)

  constructor(@Inject(KYSELY_MODULE_CONNECTION_TOKEN) private readonly kysely: Kysely<DATABASE>) {}

  async write(input: AuditRecordInput): Promise<void> {
    try {
      await this.kysely
        .insertInto('audit_logs')
        .values({
          id: ID.generate().value,
          tenantId: input.tenantId,
          actorUserId: input.actorUserId,
          action: input.action.slice(0, 64),
          entityType: input.entityType,
          entityId: input.entityId,
          method: input.method,
          path: input.path.slice(0, 255),
          statusCode: input.statusCode,
          payloadJson: input.payload,
          ip: input.ip
        })
        .execute()
    } catch (error) {
      // 审计写失败不能影响业务响应
      this.logger.error(`写审计日志失败: ${input.method} ${input.path}`, error as Error)
    }
  }
}
