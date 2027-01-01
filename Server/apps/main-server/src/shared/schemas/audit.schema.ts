import { index, int, json, mysqlTable, timestamp, varchar } from 'drizzle-orm/mysql-core'

export const auditLogs = mysqlTable(
  'audit_logs',
  {
    id: varchar('id', { length: 40 }).primaryKey(),
    tenantId: varchar('tenantId', { length: 40 }).notNull(),
    actorUserId: varchar('actorUserId', { length: 40 }).notNull(),
    action: varchar('action', { length: 64 }).notNull(),
    entityType: varchar('entityType', { length: 40 }),
    entityId: varchar('entityId', { length: 40 }),
    method: varchar('method', { length: 16 }).notNull(),
    path: varchar('path', { length: 255 }).notNull(),
    statusCode: int('statusCode').notNull(),
    payloadJson: json('payloadJson').$type<Record<string, unknown>>(),
    ip: varchar('ip', { length: 64 }),
    createdAt: timestamp('createdAt').notNull().defaultNow()
  },
  (t) => ({
    idxAuditLogsTenantCreatedAt: index('idx_audit_logs_tenant_created_at').on(t.tenantId, t.createdAt),
    idxAuditLogsActorCreatedAt: index('idx_audit_logs_actor_created_at').on(t.actorUserId, t.createdAt)
  })
)
