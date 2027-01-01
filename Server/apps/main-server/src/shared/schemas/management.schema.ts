import { DanceStyleEnum } from '../../manage/types/dance-style.enum'
import { EventStatusEnum } from '../../manage/types/event-status.enum'
import { EventTypeEnum } from '../../manage/types/event-type.enum'
import { IntroductionTypeEnum } from '../../manage/types/introduction-type.enum'
import { MatchStatusEnum } from '../../manage/types/match-status.enum'
import { OfficialFunctionTypeEnum } from '../../manage/types/official-function-type.enum'
import { tenants, users } from './user.schema'
import {
  boolean,
  datetime,
  json,
  longtext,
  mysqlEnum,
  mysqlTable,
  timestamp,
  unique,
  varchar
} from 'drizzle-orm/mysql-core'

export const seasons = mysqlTable('seasons', {
  id: varchar('id', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  logoPath: varchar('logoPath', { length: 255 }),
  visualPath: varchar('visualPath', { length: 255 }),
  startFrom: datetime('startFrom'),
  endAt: datetime('endAt'),
  tenantId: varchar('tenantId', { length: 40 })
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const matches = mysqlTable('matches', {
  id: varchar('id', { length: 40 }).primaryKey(),
  location: json('location').$type<{
    coordinate: { latitude: number; longitude: number } | null
    address: string
    // 结构化地址（新增，旧数据无这些键）：省 / 市 / 区县 / 详细地址
    province?: string | null
    city?: string | null
    district?: string | null
    detail?: string | null
  }>(),
  name: varchar('name', { length: 255 }).notNull(),
  status: mysqlEnum('status', [MatchStatusEnum.NEW, MatchStatusEnum.RUNNING, MatchStatusEnum.FINISHED])
    .notNull()
    .default(MatchStatusEnum.NEW),
  visualPath: varchar('visualPath', { length: 255 }),
  competitionStartFrom: datetime('competitionStartFrom').notNull(),
  competitionEndAt: datetime('competitionEndAt').notNull(),
  seasonId: varchar('seasonId', { length: 40 }).references(() => seasons.id, {
    onDelete: 'cascade'
  }),
  tenantId: varchar('tenantId', { length: 40 })
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const events = mysqlTable(
  'events',
  {
    id: varchar('id', { length: 40 }).primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    type: mysqlEnum('type', [EventTypeEnum.SINGLE, EventTypeEnum.CREW]).notNull(),
    style: mysqlEnum('style', [
      DanceStyleEnum.BREAKING,
      DanceStyleEnum.LOCKING,
      DanceStyleEnum.POPPING,
      DanceStyleEnum.ROUTING
    ]).notNull(),
    status: mysqlEnum('status', [EventStatusEnum.NEW, EventStatusEnum.RUNNING, EventStatusEnum.FINISHED])
      .notNull()
      .default(EventStatusEnum.NEW),
    bibNoSpec: json('bibNoSpec')
      .$type<{
        prefix: string | null
        suffix: string | null
        startNo: number
        endNo: number
      }>()
      .notNull(),
    matchId: varchar('matchId', { length: 40 })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    tenantId: varchar('tenantId', { length: 40 })
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
  },
  (t) => ({
    eventsUnq1: unique().on(t.name, t.matchId)
  })
)

export const introductions = mysqlTable(
  'introductions',
  {
    content: longtext('content').notNull(),
    type: mysqlEnum('type', [
      IntroductionTypeEnum.MATCH,
      IntroductionTypeEnum.SEASON,
      IntroductionTypeEnum.OFFICIAL
    ]).notNull(),
    ownerId: varchar('ownerId', { length: 40 }).notNull(),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
  },
  (t) => ({
    introductionsUnq1: unique().on(t.type, t.ownerId)
  })
)

export const moments = mysqlTable('moments', {
  id: varchar('id', { length: 40 }).primaryKey(),
  path: varchar('path', { length: 255 }).notNull(),
  description: varchar('description', { length: 255 }),
  matchId: varchar('matchId', { length: 40 })
    .notNull()
    .references(() => matches.id, { onDelete: 'cascade' }),
  tenantId: varchar('tenantId', { length: 40 })
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const officials = mysqlTable('officials', {
  id: varchar('id', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  title: varchar('title', { length: 255 }),
  country: varchar('country', { length: 255 }).notNull(),
  functionType: mysqlEnum('functionType', [
    OfficialFunctionTypeEnum.DJ,
    OfficialFunctionTypeEnum.MC,
    OfficialFunctionTypeEnum.JUDGE,
    OfficialFunctionTypeEnum.HEAD_JUDGE,
    OfficialFunctionTypeEnum.CHAIR,
    OfficialFunctionTypeEnum.CALL_ROOM,
    OfficialFunctionTypeEnum.CHECK_IN
  ]).notNull(),
  avatarPath: varchar('avatarPath', { length: 255 }),
  matchId: varchar('matchId', { length: 40 })
    .notNull()
    .references(() => matches.id, { onDelete: 'cascade' }),
  tenantId: varchar('tenantId', { length: 40 })
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  userId: varchar('userId', { length: 40 }).references(() => users.id, {
    onDelete: 'set null'
  }),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const athletes = mysqlTable('athletes', {
  id: varchar('id', { length: 40 }).primaryKey(),
  nickname: varchar('nickname', { length: 255 }),
  clubName: varchar('clubName', { length: 255 }),
  country: varchar('country', { length: 255 }),
  artPhotoPath: varchar('artPhotoPath', { length: 255 }),
  userId: varchar('userId', { length: 40 }).references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const teams = mysqlTable('teams', {
  id: varchar('id', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: varchar('description', { length: 255 }).notNull(),
  logoPath: varchar('logoPath', { length: 255 }).notNull(),
  clubName: varchar('clubName', { length: 255 }),
  country: varchar('country', { length: 255 }),
  userId: varchar('userId', { length: 40 }).references(() => users.id),
  invite: json('invite').$type<{ code: string; expiredAt: string }>(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const teamMembers = mysqlTable(
  'team_members',
  {
    id: varchar('id', { length: 40 }).primaryKey(),
    teamId: varchar('teamId', { length: 40 })
      .references(() => teams.id, { onDelete: 'cascade' })
      .notNull(),
    athleteId: varchar('athleteId', { length: 40 })
      .references(() => athletes.id, {
        onDelete: 'cascade'
      })
      .notNull(),
    userId: varchar('userId', { length: 40 })
      .references(() => users.id, {
        onDelete: 'cascade'
      })
      .notNull(),
    isOwner: boolean('isOwner').notNull(),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
  },
  (t) => ({
    teamMembersUnq1: unique().on(t.teamId, t.athleteId),
    teamMembersUnq2: unique().on(t.teamId, t.athleteId, t.userId)
  })
)
