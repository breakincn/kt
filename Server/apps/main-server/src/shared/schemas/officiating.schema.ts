import { JudgingRule } from '../../officiating/domain/judging-rule'
import { CardComputation, RankingBlocker } from '../../officiating/domain/scoring-engine'
import { BattleSnapshot } from '../../officiating/domain/publication'
import { battles, groups, phases } from './battle.schema'
import { events, matches, officials } from './management.schema'
import { tenants, users } from './user.schema'
import { boolean, int, json, mysqlEnum, mysqlTable, timestamp, unique, varchar } from 'drizzle-orm/mysql-core'

export const officiatingRuleConfigs = mysqlTable(
  'officiating_rule_configs',
  {
    id: varchar('id', { length: 40 }).primaryKey(),
    tenantId: varchar('tenantId', { length: 40 })
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    eventId: varchar('eventId', { length: 40 })
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    phaseId: varchar('phaseId', { length: 40 }).references(() => phases.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    config: json('config').$type<JudgingRule>().notNull(),
    version: int('version').notNull(),
    createdBy: varchar('createdBy', { length: 40 }).notNull(),
    createdAt: timestamp('createdAt').notNull().defaultNow()
  },
  (t) => ({
    ruleConfigVersionUnique: unique().on(t.tenantId, t.eventId, t.version)
  })
)

export const officiatingPublications = mysqlTable('officiating_publications', {
  id: varchar('id', { length: 40 }).primaryKey(),
  tenantId: varchar('tenantId', { length: 40 })
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  matchId: varchar('matchId', { length: 40 })
    .notNull()
    .references(() => matches.id, { onDelete: 'cascade' }),
  eventId: varchar('eventId', { length: 40 })
    .notNull()
    .references(() => events.id, { onDelete: 'cascade' }),
  phaseId: varchar('phaseId', { length: 40 })
    .notNull()
    .references(() => phases.id, { onDelete: 'cascade' }),
  groupId: varchar('groupId', { length: 40 })
    .notNull()
    .references(() => groups.id, { onDelete: 'cascade' }),
  battleId: varchar('battleId', { length: 40 })
    .notNull()
    .unique()
    .references(() => battles.id, { onDelete: 'cascade' }),
  battleSnapshot: json('battleSnapshot').$type<BattleSnapshot>().notNull(),
  judgeOfficialIds: json('judgeOfficialIds').$type<string[]>().notNull(),
  ruleConfig: json('ruleConfig').$type<JudgingRule>().notNull(),
  ruleSource: varchar('ruleSource', { length: 32 }).notNull(),
  ruleConfigId: varchar('ruleConfigId', { length: 40 }),
  ruleHash: varchar('ruleHash', { length: 64 }).notNull(),
  fingerprint: varchar('fingerprint', { length: 64 }).notNull(),
  status: mysqlEnum('status', ['draft', 'published', 'cancelled']).notNull().default('draft'),
  version: int('version').notNull().default(1),
  createdBy: varchar('createdBy', { length: 40 }).notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow(),
  publishedAt: timestamp('publishedAt'),
  cancelledAt: timestamp('cancelledAt'),
  firstSubmittedAt: timestamp('firstSubmittedAt')
})

export const officiatingTasks = mysqlTable(
  'officiating_tasks',
  {
    id: varchar('id', { length: 40 }).primaryKey(),
    publicationId: varchar('publicationId', { length: 40 })
      .notNull()
      .references(() => officiatingPublications.id, { onDelete: 'cascade' }),
    battleId: varchar('battleId', { length: 40 })
      .notNull()
      .references(() => battles.id, { onDelete: 'cascade' }),
    officialId: varchar('officialId', { length: 40 })
      .notNull()
      .references(() => officials.id, { onDelete: 'restrict' }),
    refereeId: varchar('refereeId', { length: 40 }).notNull(),
    userId: varchar('userId', { length: 40 })
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    judgeName: varchar('judgeName', { length: 255 }).notNull(),
    status: mysqlEnum('status', ['pending', 'submitted', 'absent']).notNull().default('pending'),
    currentRevision: int('currentRevision').notNull().default(0),
    isAbsent: boolean('isAbsent').notNull().default(false),
    absenceReason: varchar('absenceReason', { length: 500 }),
    absentByUserId: varchar('absentByUserId', { length: 40 }),
    absentAt: timestamp('absentAt'),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
  },
  (t) => ({
    taskUnique: unique().on(t.publicationId, t.officialId)
  })
)

export const officiatingScoreCards = mysqlTable(
  'officiating_score_cards',
  {
    id: varchar('id', { length: 40 }).primaryKey(),
    taskId: varchar('taskId', { length: 40 })
      .notNull()
      .references(() => officiatingTasks.id, { onDelete: 'cascade' }),
    publicationId: varchar('publicationId', { length: 40 })
      .notNull()
      .references(() => officiatingPublications.id, { onDelete: 'cascade' }),
    battleId: varchar('battleId', { length: 40 }).notNull(),
    roundId: varchar('roundId', { length: 40 }).notNull(),
    revision: int('revision').notNull(),
    status: mysqlEnum('status', ['submitted', 'returned']).notNull().default('submitted'),
    inputJson: json('inputJson').$type<unknown>().notNull(),
    computedJson: json('computedJson').$type<CardComputation>().notNull(),
    idempotencyKey: varchar('idempotencyKey', { length: 100 }).notNull(),
    submittedByUserId: varchar('submittedByUserId', { length: 40 }).notNull(),
    submittedAt: timestamp('submittedAt').notNull().defaultNow(),
    returnedByUserId: varchar('returnedByUserId', { length: 40 }),
    returnedAt: timestamp('returnedAt'),
    returnReason: varchar('returnReason', { length: 500 }),
    createdAt: timestamp('createdAt').notNull().defaultNow()
  },
  (t) => ({
    taskRevisionUnique: unique().on(t.taskId, t.revision),
    taskIdempotencyUnique: unique().on(t.taskId, t.idempotencyKey)
  })
)

export const officiatingBattleResults = mysqlTable(
  'officiating_battle_results',
  {
    id: varchar('id', { length: 40 }).primaryKey(),
    publicationId: varchar('publicationId', { length: 40 })
      .notNull()
      .references(() => officiatingPublications.id, { onDelete: 'cascade' }),
    battleId: varchar('battleId', { length: 40 }).notNull(),
    version: int('version').notNull(),
    status: mysqlEnum('status', ['confirmed', 'locked', 'superseded']).notNull().default('confirmed'),
    resultJson: json('resultJson').$type<Record<string, unknown>>().notNull(),
    blockersJson: json('blockersJson').$type<RankingBlocker[]>().notNull(),
    sourceCardIds: json('sourceCardIds').$type<string[]>().notNull(),
    createdBy: varchar('createdBy', { length: 40 }).notNull(),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    confirmedBy: varchar('confirmedBy', { length: 40 }).notNull(),
    confirmedAt: timestamp('confirmedAt').notNull().defaultNow(),
    lockedBy: varchar('lockedBy', { length: 40 }),
    lockedAt: timestamp('lockedAt')
  },
  (t) => ({
    battleVersionUnique: unique().on(t.battleId, t.version)
  })
)

export const officiatingRankingSnapshots = mysqlTable(
  'officiating_ranking_snapshots',
  {
    id: varchar('id', { length: 40 }).primaryKey(),
    tenantId: varchar('tenantId', { length: 40 }).notNull(),
    matchId: varchar('matchId', { length: 40 }).notNull(),
    phaseId: varchar('phaseId', { length: 40 }).notNull(),
    groupId: varchar('groupId', { length: 40 }).notNull(),
    scopeKey: varchar('scopeKey', { length: 128 }).notNull(),
    version: int('version').notNull(),
    status: mysqlEnum('status', ['confirmed', 'locked', 'superseded']).notNull().default('confirmed'),
    rowsJson: json('rowsJson').$type<Record<string, unknown>[]>().notNull(),
    blockersJson: json('blockersJson').$type<RankingBlocker[]>().notNull(),
    sourceResultVersions: json('sourceResultVersions').$type<Record<string, unknown>[]>().notNull(),
    hash: varchar('hash', { length: 64 }).notNull(),
    createdBy: varchar('createdBy', { length: 40 }).notNull(),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    confirmedBy: varchar('confirmedBy', { length: 40 }).notNull(),
    confirmedAt: timestamp('confirmedAt').notNull().defaultNow(),
    lockedBy: varchar('lockedBy', { length: 40 }),
    lockedAt: timestamp('lockedAt')
  },
  (t) => ({
    scopeVersionUnique: unique().on(t.scopeKey, t.version)
  })
)

export const officiatingCorrectionCases = mysqlTable('officiating_correction_cases', {
  id: varchar('id', { length: 40 }).primaryKey(),
  tenantId: varchar('tenantId', { length: 40 }).notNull(),
  matchId: varchar('matchId', { length: 40 }).notNull(),
  publicationId: varchar('publicationId', { length: 40 })
    .notNull()
    .references(() => officiatingPublications.id, { onDelete: 'cascade' }),
  battleId: varchar('battleId', { length: 40 }).notNull(),
  taskId: varchar('taskId', { length: 40 })
    .notNull()
    .references(() => officiatingTasks.id, { onDelete: 'cascade' }),
  targetOfficialId: varchar('targetOfficialId', { length: 40 }).notNull(),
  targetUserId: varchar('targetUserId', { length: 40 }).notNull(),
  targetJudgeName: varchar('targetJudgeName', { length: 255 }).notNull(),
  replacementOfficialId: varchar('replacementOfficialId', { length: 40 }),
  replacementUserId: varchar('replacementUserId', { length: 40 }),
  replacementJudgeName: varchar('replacementJudgeName', { length: 255 }),
  replacementRefereeId: varchar('replacementRefereeId', { length: 40 }),
  status: mysqlEnum('status', ['requested', 'approved', 'rejected', 'resubmitted', 'applied'])
    .notNull()
    .default('requested'),
  reason: varchar('reason', { length: 500 }).notNull(),
  requestedByUserId: varchar('requestedByUserId', { length: 40 }).notNull(),
  requestedAt: timestamp('requestedAt').notNull().defaultNow(),
  reviewedByUserId: varchar('reviewedByUserId', { length: 40 }),
  reviewedAt: timestamp('reviewedAt'),
  reviewNote: varchar('reviewNote', { length: 500 }),
  appliedAt: timestamp('appliedAt'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const officiatingAdvancementMappings = mysqlTable(
  'officiating_advancement_mappings',
  {
    id: varchar('id', { length: 40 }).primaryKey(),
    tenantId: varchar('tenantId', { length: 40 }).notNull(),
    matchId: varchar('matchId', { length: 40 }).notNull(),
    sourceGroupId: varchar('sourceGroupId', { length: 40 }).notNull(),
    sourceRank: int('sourceRank').notNull(),
    targetBattleId: varchar('targetBattleId', { length: 40 }).notNull(),
    targetBreakerId: varchar('targetBreakerId', { length: 40 }).notNull(),
    createdBy: varchar('createdBy', { length: 40 }).notNull(),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
  },
  (t) => ({
    targetBreakerUnique: unique().on(t.targetBreakerId),
    sourceRankUnique: unique().on(t.sourceGroupId, t.sourceRank)
  })
)

export const officiatingAdvancementApplications = mysqlTable(
  'officiating_advancement_applications',
  {
    id: varchar('id', { length: 40 }).primaryKey(),
    tenantId: varchar('tenantId', { length: 40 }).notNull(),
    matchId: varchar('matchId', { length: 40 }).notNull(),
    mappingId: varchar('mappingId', { length: 40 }).notNull(),
    sourceGroupId: varchar('sourceGroupId', { length: 40 }).notNull(),
    sourceRank: int('sourceRank').notNull(),
    snapshotId: varchar('snapshotId', { length: 40 }).notNull(),
    sourceGroupMemberId: varchar('sourceGroupMemberId', { length: 40 }).notNull(),
    sourceParticipantId: varchar('sourceParticipantId', { length: 40 }),
    sourceName: varchar('sourceName', { length: 255 }).notNull(),
    targetBattleId: varchar('targetBattleId', { length: 40 }).notNull(),
    targetBreakerId: varchar('targetBreakerId', { length: 40 }).notNull(),
    appliedByUserId: varchar('appliedByUserId', { length: 40 }).notNull(),
    appliedAt: timestamp('appliedAt').notNull().defaultNow(),
    createdAt: timestamp('createdAt').notNull().defaultNow()
  },
  (t) => ({
    mappingUnique: unique().on(t.mappingId),
    targetBreakerUnique: unique().on(t.targetBreakerId)
  })
)

export const officiatingAuditLogs = mysqlTable('officiating_audit_logs', {
  id: varchar('id', { length: 40 }).primaryKey(),
  tenantId: varchar('tenantId', { length: 40 }).notNull(),
  publicationId: varchar('publicationId', { length: 40 }),
  battleId: varchar('battleId', { length: 40 }),
  entityType: varchar('entityType', { length: 40 }).notNull(),
  entityId: varchar('entityId', { length: 40 }).notNull(),
  action: varchar('action', { length: 64 }).notNull(),
  actorUserId: varchar('actorUserId', { length: 40 }).notNull(),
  reason: varchar('reason', { length: 500 }),
  payloadJson: json('payloadJson').$type<Record<string, unknown>>(),
  createdAt: timestamp('createdAt').notNull().defaultNow()
})
