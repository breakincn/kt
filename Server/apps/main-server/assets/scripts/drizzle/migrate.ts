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
    database: configInToml.db.mysql.database
  })
  .then(async (connection) => {
    const db = drizzle(connection)
    await migrate(db, { migrationsFolder: './assets/scripts/drizzle/migrations' })
    await connection.end()
  })
