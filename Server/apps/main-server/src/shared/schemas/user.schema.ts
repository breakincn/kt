import { PlatformType } from '../../user/types/payload'
import { UserRoleTypeEnum } from '../../user/types/user-role-type.enum'
import { boolean, mysqlEnum, mysqlTable, timestamp, unique, varchar } from 'drizzle-orm/mysql-core'

export const tenants = mysqlTable('tenants', {
  id: varchar('id', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull().unique(),
  phone: varchar('phone', { length: 255 }),
  avatarPath: varchar('avatarPath', { length: 255 }),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const users = mysqlTable('users', {
  id: varchar('id', { length: 40 }).primaryKey(),
  nickname: varchar('nickname', { length: 255 }),
  role: mysqlEnum('role', [
    UserRoleTypeEnum.ADMIN,
    UserRoleTypeEnum.JUDGE,
    UserRoleTypeEnum.HEAD_JUDGE,
    UserRoleTypeEnum.CHAIR,
    UserRoleTypeEnum.PLAYER,
    UserRoleTypeEnum.TENANT_ADMIN,
    UserRoleTypeEnum.CALL_ROOM,
    UserRoleTypeEnum.CHECK_IN
  ]).notNull(),
  avatarPath: varchar('avatarPath', { length: 255 }),
  isBlocked: boolean('isBlocked').notNull().default(false),
  tenantId: varchar('tenantId', { length: 40 }).references(() => tenants.id, {
    onDelete: 'cascade'
  }),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow().onUpdateNow()
})

export const normalPassports = mysqlTable('normal_passports', {
  username: varchar('username', { length: 255 }).notNull().unique(),
  email: varchar('email', { length: 255 }).unique(),
  phone: varchar('phone', { length: 255 }).unique(),
  password: varchar('password', { length: 255 }).notNull(),
  userId: varchar('userId', { length: 40 })
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' })
})

export const wechatPassports = mysqlTable('wechat_passports', {
  openId: varchar('openId', { length: 255 }).notNull().unique(),
  unionId: varchar('unionId', { length: 255 }).unique(),
  sessionKey: varchar('sessionKey', { length: 255 }).notNull().unique(),
  userId: varchar('userId', { length: 40 })
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' })
})

export const codePassports = mysqlTable('code_passports', {
  code: varchar('code', { length: 255 }).notNull().unique(),
  userId: varchar('userId', { length: 40 })
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' })
})

export const refreshTokens = mysqlTable(
  'refresh_tokens',
  {
    token: varchar('token', { length: 500 }).notNull().unique(),
    platform: mysqlEnum('platform', [
      PlatformType.WEB,
      PlatformType.MOBILE_APP,
      PlatformType.WECHAT_MINI_PROGRAM
    ]).notNull(),
    userId: varchar('userId', { length: 40 })
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' })
  },
  (t) => ({
    refreshTokensUnq1: unique().on(t.platform, t.userId)
  })
)
