import { mysqlTable, varchar } from 'drizzle-orm/mysql-core'

export const matches = mysqlTable('matches', {
  id: varchar('id', { length: 40 }).primaryKey()
})

export const boards = mysqlTable('boards', {
  id: varchar('id', { length: 40 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 255 }).notNull(),
  matchId: varchar('matchId', { length: 40 })
    .references(() => matches.id, { onDelete: 'cascade' })
    .notNull()
})
