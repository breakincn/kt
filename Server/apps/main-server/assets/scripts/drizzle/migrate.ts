import { parse } from '@ltd/j-toml'
import { drizzle } from 'drizzle-orm/mysql2'
import { migrate } from 'drizzle-orm/mysql2/migrator'
import { readFileSync } from 'fs'
import mysql2 from 'mysql2/promise'
import { resolve } from 'path'

const env = process.env.NODE_ENV ?? 'development'

const loadTomlFrom = (path: string): Record<string, any> => {
  return parse(readFileSync(path, 'utf-8'), { bigint: false })
}

const configInToml = loadTomlFrom(resolve(__dirname, `../../configs/${env}.config.toml`))

mysql2
  .createConnection({
    host: configInToml.db.mysql.host,
    port: configInToml.db.mysql.port,
    user: configInToml.db.mysql.user,
    password: configInToml.db.mysql.password,
    database: configInToml.db.mysql.database,
    // drizzle 生成的迁移文件不带 statement-breakpoint，migrator 会把整个文件当一条语句发出去，
    // 不开多语句时 MySQL 会直接报语法错误
    multipleStatements: true
  })
  .then(async (connection) => {
    const db = drizzle(connection)
    await migrate(db, { migrationsFolder: './assets/scripts/drizzle/migrations' })
    await connection.end()
  })
