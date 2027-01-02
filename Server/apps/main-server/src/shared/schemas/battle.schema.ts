import { BattleTypeEnum } from '../../battle/domain/model/battle/battle.entity'
import { BreakerTypeEnum } from '../../battle/domain/model/battle/breaker.entity'
import { BreakerColorEnum } from '../../battle/domain/model/battle/breaker/breaker-hbd.vo'
import { ParticipantTypeEnum } from '../../battle/domain/model/participant.entity'
import { ArenaStatusEnum } from '../../battle/type/arena-status.enum'
import { BoardDisplayCategoryEnum } from '../../battle/type/board-display-category.enum'
import { BoardDisplayKindEnum } from '../../battle/type/board-display-kind.enum'
import { GradeTypeEnum } from '../../battle/type/grade-type.enum'
import { PhaseAliasEnum } from '../../battle/type/phase-alias.enum'
import { PhaseTypeEnum } from '../../battle/type/phase-type.enum'
import { RunningStatusEnum } from '../../battle/type/running-status.enum'
import { events, matches } from './management.schema'
import { boolean, int, json, mysqlEnum, mysqlTable, timestamp, varchar } from 'drizzle-orm/mysql-core'

export const participants = mysqlTable('participants', {
  id: varchar('id', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  bibNo: varchar('bibNo', { length: 255 }).notNull(),
  isExempt: boolean('isExempt').notNull(),
  initialRank: int('initialRank'),
  type: mysqlEnum('type', [ParticipantTypeEnum.INDIVIDUAL, ParticipantTypeEnum.TEAM]).notNull(),
  representId: varchar('representId', { length: 40 }).notNull(),
  athletes: json('athletes').$type<string[]>().notNull(),
  eventId: varchar('eventId', { length: 40 })
    .references(() => events.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const formats = mysqlTable('formats', {
  id: varchar('id', { length: 40 }).primaryKey(),
  eventId: varchar('eventId', { length: 40 })
    .references(() => events.id, { onDelete: 'cascade' })
    .notNull(),
  status: mysqlEnum('status', [
    RunningStatusEnum.NEW,
    RunningStatusEnum.READY,
    RunningStatusEnum.RUNNING,
    RunningStatusEnum.FINISHED
  ]).notNull()
})

export const phases = mysqlTable('phases', {
  id: varchar('id', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  status: mysqlEnum('status', [
    RunningStatusEnum.NEW,
    RunningStatusEnum.READY,
    RunningStatusEnum.RUNNING,
    RunningStatusEnum.FINISHED
  ]).notNull(),
  index: int('index').notNull(),
  type: mysqlEnum('type', [
    PhaseTypeEnum.SELECTION,
    PhaseTypeEnum.QUALIFICATION,
    PhaseTypeEnum.ROUND_ROBIN,
    PhaseTypeEnum.KNOCKOUT,
    PhaseTypeEnum.SEVEN_TO_SMOKE,
    PhaseTypeEnum.COUNTRY_BATTLE,
    PhaseTypeEnum.SOLO_STANDINGS
  ]).notNull(),
  schema: json('schema')
    .$type<{
      promotion?: number
      grade: {
        type: GradeTypeEnum
        dimensions: {
          name: string
          value: number
        }[]
      }
      onFloor?: number
      rounds?: number
      steps?: {
        rounds: number
      }[]
    }>()
    .notNull(),
  alias: json('alias').$type<PhaseAliasEnum[]>().notNull(),
  formatId: varchar('formatId', { length: 40 })
    .references(() => formats.id, { onDelete: 'cascade' })
    .notNull(),
  eventId: varchar('eventId', { length: 40 })
    .references(() => events.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const arenaSchemas = mysqlTable('arena_schemas', {
  id: varchar('id', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  matchId: varchar('matchId', { length: 40 })
    .references(() => matches.id, { onDelete: 'cascade' })
    .notNull(),
  referees: json('referees').$type<string[][]>().notNull()
})

export const schedules = mysqlTable('schedules', {
  id: varchar('id', { length: 40 }).primaryKey(),
  status: mysqlEnum('status', [
    RunningStatusEnum.NEW,
    RunningStatusEnum.READY,
    RunningStatusEnum.RUNNING,
    RunningStatusEnum.FINISHED
  ]).notNull(),
  matchId: varchar('matchId', { length: 40 })
    .references(() => matches.id, { onDelete: 'cascade' })
    .notNull()
})

export const units = mysqlTable('units', {
  id: varchar('id', { length: 40 }).primaryKey(),
  index: int('index').notNull(),
  matchId: varchar('matchId', { length: 40 })
    .references(() => matches.id, { onDelete: 'cascade' })
    .notNull(),
  scheduleId: varchar('scheduleId', { length: 40 })
    .references(() => schedules.id, { onDelete: 'cascade' })
    .notNull(),
  expectedStartFrom: timestamp('expectedStartFrom'),
  expectedEndAt: timestamp('expectedEndAt'),
  actualStartFrom: timestamp('actualStartFrom'),
  actualEndAt: timestamp('actualEndAt'),
  status: mysqlEnum('status', [
    RunningStatusEnum.NEW,
    RunningStatusEnum.READY,
    RunningStatusEnum.RUNNING,
    RunningStatusEnum.FINISHED
  ]).notNull(),
  arenaSchema: json('arenaSchema').$type<{ name: string; referees: string[][] }>(),
  tenantId: varchar('tenantId', { length: 40 }).notNull()
})

export const sections = mysqlTable('sections', {
  id: varchar('id', { length: 40 }).primaryKey(),
  index: int('index').notNull(),
  phaseId: varchar('phaseId', { length: 40 })
    .references(() => phases.id, { onDelete: 'cascade' })
    .notNull(),
  unitId: varchar('unitId', { length: 40 })
    .references(() => units.id, { onDelete: 'cascade' })
    .notNull(),
  cypher: int('cypher').notNull(),
  alias: varchar('alias', { length: 255 }).notNull()
})

export const gradeSchemas = mysqlTable('grade_schemas', {
  id: varchar('id', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  type: mysqlEnum('type', [GradeTypeEnum.PERCENTAGE, GradeTypeEnum.VOTE]).notNull(),
  dimensions: json('dimensions').$type<{ name: string; value: number }[]>().notNull(),
  tenantId: varchar('tenantId', { length: 40 }).notNull()
})

export const arenas = mysqlTable('arenas', {
  id: varchar('id', { length: 40 }).primaryKey(),
  matchId: varchar('matchId', { length: 40 })
    .references(() => matches.id, { onDelete: 'cascade' })
    .notNull(),
  unitId: varchar('unitId', { length: 40 }).references(() => units.id, { onDelete: 'cascade' }),
  status: mysqlEnum('status', [ArenaStatusEnum.FREE, ArenaStatusEnum.READY, ArenaStatusEnum.BUSY]).notNull()
})

export const boards = mysqlTable('boards', {
  id: varchar('id', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 255 }).notNull(),
  arenaId: varchar('arenaId', { length: 40 })
    .references(() => arenas.id, { onDelete: 'cascade' })
    .notNull()
})

// 屏幕当前显示什么单独成表：arena.repo 的 saveBoards 会删除聚合外的 board 并只回写 name/code，
// 状态挂在 boards 上会被 Arena 聚合的保存逻辑覆盖
export const boardDisplays = mysqlTable('board_displays', {
  boardId: varchar('boardId', { length: 40 })
    .primaryKey()
    .references(() => boards.id, { onDelete: 'cascade' }),
  tenantId: varchar('tenantId', { length: 40 }).notNull(),
  matchId: varchar('matchId', { length: 40 })
    .references(() => matches.id, { onDelete: 'cascade' })
    .notNull(),
  category: mysqlEnum('category', [BoardDisplayCategoryEnum.LIVE, BoardDisplayCategoryEnum.GENERAL])
    .notNull()
    .default(BoardDisplayCategoryEnum.LIVE),
  kind: mysqlEnum('kind', [
    BoardDisplayKindEnum.STANDBY,
    BoardDisplayKindEnum.WELCOME,
    BoardDisplayKindEnum.RUNNING_ORDER,
    BoardDisplayKindEnum.LIVE_BATTLE,
    BoardDisplayKindEnum.SCORE_SHEET,
    BoardDisplayKindEnum.RANKING
  ])
    .notNull()
    .default(BoardDisplayKindEnum.STANDBY),
  params: json('params')
    .$type<{ welcomeIndex?: number; phaseId?: string; groupId?: string; battleId?: string }>()
    .notNull(),
  revision: int('revision').notNull().default(1),
  updatedBy: varchar('updatedBy', { length: 40 }),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const cyphers = mysqlTable('cyphers', {
  id: varchar('id', { length: 40 }).primaryKey(),
  index: int('index').notNull(),
  arenaId: varchar('arenaId', { length: 40 })
    .references(() => arenas.id, { onDelete: 'cascade' })
    .notNull(),
  boards: json('boards').$type<string[]>().notNull(),
  referees: json('referees').$type<string[]>().notNull(),
  finishedBattleSets: json('finishedBattleSets').$type<string[][]>().notNull(),
  runningBattleSets: json('runningBattleSets').$type<string[][]>().notNull(),
  pendingBattleSets: json('pendingBattleSets').$type<string[][]>().notNull()
})

// export const bindings = mysqlTable('bindings', {
//   id: varchar('id', { length: 40 }).primaryKey(),
//   arenaId: varchar('arenaId', { length: 40 })
//     .references(() => arenas.id, { onDelete: 'cascade' })
//     .notNull(),
//   boardId: varchar('boardId', { length: 40 })
//     .references(() => boards.id, { onDelete: 'cascade' })
//     .notNull(),
//   cypherId: varchar('cypherId', { length: 40 })
//     .references(() => cyphers.id, { onDelete: 'cascade' })
//     .notNull()
// })

export const groups = mysqlTable('groups', {
  id: varchar('id', { length: 40 }).primaryKey(),
  index: int('index').notNull(),
  phaseId: varchar('phaseId', { length: 40 })
    .references(() => phases.id, { onDelete: 'cascade' })
    .notNull()
})

export const groupMembers = mysqlTable('group_members', {
  id: varchar('id', { length: 40 }).primaryKey(),
  groupId: varchar('groupId', { length: 40 })
    .references(() => groups.id, { onDelete: 'cascade' })
    .notNull(),
  participantId: varchar('participantId', { length: 40 })
    .references(() => participants.id)
    .notNull(),
  standing: int('standing'),
  score: int('score'),
  round: int('round'),
  vote: int('vote')
})

export const battles = mysqlTable('battles', {
  id: varchar('id', { length: 40 }).primaryKey(),
  status: mysqlEnum('status', [
    RunningStatusEnum.NEW,
    RunningStatusEnum.READY,
    RunningStatusEnum.RUNNING,
    RunningStatusEnum.FINISHED
  ]).notNull(),
  index: int('index').notNull(),
  type: mysqlEnum('type', [BattleTypeEnum.SOLO, BattleTypeEnum.VERSUS]).notNull(),
  summaries: json('summaries')
    .$type<
      {
        breakerId: string
        score: number | null
        round: number | null
        vote: number | null
      }[]
    >()
    .notNull(),
  groupId: varchar('groupId', { length: 40 })
    .references(() => groups.id, { onDelete: 'cascade' })
    .notNull(),
  phaseId: varchar('phaseId', { length: 40 })
    .references(() => phases.id, { onDelete: 'cascade' })
    .notNull(),
  phaseAlias: mysqlEnum('phaseAlias', [
    PhaseAliasEnum.SELECTION,
    PhaseAliasEnum.QUALIFICATION,
    PhaseAliasEnum.ROUND_ROBIN,
    PhaseAliasEnum.KO_TOP_64,
    PhaseAliasEnum.KO_TOP_32,
    PhaseAliasEnum.KO_TOP_16,
    PhaseAliasEnum.KO_QUARTER_FINAL,
    PhaseAliasEnum.KO_SEMI_FINAL,
    PhaseAliasEnum.KO_BRONZE,
    PhaseAliasEnum.KO_GOLDEN
  ]).notNull(),
  startFrom: timestamp('startFrom'),
  endAt: timestamp('endAt')
})

export const breakers = mysqlTable('breakers', {
  id: varchar('id', { length: 40 }).primaryKey(),
  type: mysqlEnum('type', [BreakerTypeEnum.BYE, BreakerTypeEnum.TBD, BreakerTypeEnum.HBD]).notNull(),
  groupMemberId: varchar('groupMemberId', { length: 40 }),
  battleId: varchar('battleId', { length: 40 })
    .references(() => battles.id, { onDelete: 'cascade' })
    .notNull(),
  color: mysqlEnum('color', [BreakerColorEnum.RED, BreakerColorEnum.BLUE, BreakerColorEnum.TBD, BreakerColorEnum.NONE])
})

export const referees = mysqlTable('referees', {
  id: varchar('id', { length: 40 }).primaryKey(),
  officialId: varchar('officialId', { length: 40 }).notNull(),
  index: int('index').notNull(),
  name: varchar('name', { length: 40 }).notNull(),
  avatar: varchar('avatar', { length: 40 }).notNull(),
  battleId: varchar('battleId', { length: 40 })
    .references(() => battles.id, { onDelete: 'cascade' })
    .notNull()
})

export const rounds = mysqlTable('rounds', {
  id: varchar('id', { length: 40 }).primaryKey(),
  index: int('index').notNull(),
  battleId: varchar('battleId', { length: 40 })
    .references(() => battles.id, { onDelete: 'cascade' })
    .notNull(),
  summaries: json('summaries')
    .$type<
      {
        breakerId: string
        score: number | null
        round: number | null
        vote: number | null
      }[]
    >()
    .notNull()
})

export const gradings = mysqlTable('gradings', {
  id: varchar('id', { length: 40 }).primaryKey(),
  refereeId: varchar('refereeId', { length: 40 }).notNull(),
  roundId: varchar('roundId', { length: 40 })
    .references(() => rounds.id, { onDelete: 'cascade' })
    .notNull(),
  ratings: json('ratings')
    .$type<
      {
        breakerId: string
        details: { dimension: { name: string; value: number }; score: number }[]
      }[]
    >()
    .notNull()
})
