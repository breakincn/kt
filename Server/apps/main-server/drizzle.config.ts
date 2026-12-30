import { parse } from '@ltd/j-toml'
import { defineConfig } from 'drizzle-kit'
import { readFileSync } from 'fs'
import { resolve } from 'path'

const env = process.env.NODE_ENV ?? 'development'

const loadTomlFrom = (path: string): Record<string, any> => {
  return parse(readFileSync(path, 'utf-8'), { bigint: false })
}

const configInToml = loadTomlFrom(resolve(__dirname, `./assets/configs/${env}.config.toml`))

export default defineConfig({
  schema: './src/shared/schemas/index.ts',
  out: './assets/scripts/drizzle/migrations',
  driver: 'mysql2',
  dbCredentials: {
    host: configInToml.db.mysql.host,
    port: configInToml.db.mysql.port,
    user: configInToml.db.mysql.user,
    password: configInToml.db.mysql.password,
    database: configInToml.db.mysql.database
  },
  verbose: true,
  breakpoints: false
})
