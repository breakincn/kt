import { loadTomlFrom } from './load-toml.util'
import { ConfigFactory } from '@nestjs/config'

type OverrideType = 'string' | 'number' | 'boolean'

interface EnvOverride {
  path: string
  envNames: string[]
  type: OverrideType
}

const ENV_OVERRIDES: EnvOverride[] = [
  { path: 'server.host', envNames: ['SERVER_HOST'], type: 'string' },
  { path: 'server.port', envNames: ['PORT', 'SERVER_PORT'], type: 'number' },
  { path: 'server.socketPort', envNames: ['SOCKET_PORT'], type: 'number' },
  { path: 'log.level', envNames: ['LOG_LEVEL'], type: 'string' },
  { path: 'swagger.expose', envNames: ['SWAGGER_EXPOSE'], type: 'boolean' },
  { path: 'cache.redis.host', envNames: ['REDIS_HOST'], type: 'string' },
  { path: 'cache.redis.port', envNames: ['REDIS_PORT'], type: 'number' },
  { path: 'cache.redis.username', envNames: ['REDIS_USERNAME'], type: 'string' },
  { path: 'cache.redis.password', envNames: ['REDIS_PASSWORD'], type: 'string' },
  { path: 'cache.redis.db', envNames: ['REDIS_DB'], type: 'number' },
  { path: 'cache.redis.keyPrefix', envNames: ['REDIS_KEY_PREFIX'], type: 'string' },
  { path: 'db.mysql.host', envNames: ['MYSQL_HOST'], type: 'string' },
  { path: 'db.mysql.port', envNames: ['MYSQL_PORT'], type: 'number' },
  { path: 'db.mysql.user', envNames: ['MYSQL_USER'], type: 'string' },
  { path: 'db.mysql.password', envNames: ['MYSQL_PASSWORD'], type: 'string' },
  { path: 'db.mysql.database', envNames: ['MYSQL_DATABASE'], type: 'string' },
  { path: 'jwt.secret', envNames: ['JWT_SECRET'], type: 'string' },
  { path: 'wechat.appid', envNames: ['WECHAT_APPID'], type: 'string' },
  { path: 'wechat.secret', envNames: ['WECHAT_APPSECRET'], type: 'string' },
  { path: 'cos.bucket', envNames: ['COS_BUCKET'], type: 'string' },
  { path: 'cos.region', envNames: ['COS_REGION'], type: 'string' },
  { path: 'cos.publicBaseUrl', envNames: ['COS_PUBLIC_BASE_URL'], type: 'string' }
]

function readEnv(names: string[]): string | undefined {
  for (const name of names) {
    const value = process.env[name]
    if (value !== undefined && value !== '') return value
  }
  return undefined
}

function coerce(raw: string, type: OverrideType): any {
  if (type === 'number') {
    const num = Number(raw)
    return isNaN(num) ? raw : num
  }
  if (type === 'boolean') {
    return raw === 'true' || raw === '1'
  }
  return raw
}

function setByPath(target: Record<string, any>, path: string, value: any): void {
  const keys = path.split('.')
  let cursor = target
  for (let i = 0; i < keys.length - 1; i += 1) {
    const key = keys[i]
    if (!cursor[key] || typeof cursor[key] !== 'object') cursor[key] = {}
    cursor = cursor[key]
  }
  cursor[keys[keys.length - 1]] = value
}

function applyEnvOverrides(config: Record<string, any>): Record<string, any> {
  ENV_OVERRIDES.forEach((item) => {
    const raw = readEnv(item.envNames)
    if (raw !== undefined) {
      setByPath(config, item.path, coerce(raw, item.type))
    }
  })
  return config
}

export function createConfigFactoryFrom(
  configPath: string
): ConfigFactory<Record<string, any>> {
  const NODE_ENV = process.env.NODE_ENV || 'development'
  const APP_VERSION = process.env.npm_package_version
  const config = applyEnvOverrides(loadTomlFrom(configPath))
  return () => Object.assign({}, config, { NODE_ENV, APP_VERSION })
}
