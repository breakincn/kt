import { DrizzleMySqlConfig } from './interfaces/mysql.interface'
import {
  ASYNC_OPTIONS_TYPE,
  ConfigurableModuleClass,
  MODULE_OPTIONS_TOKEN,
  OPTIONS_TYPE
} from './mysql.definition'
import { DynamicModule, Global, Module } from '@nestjs/common'
import { drizzle } from 'drizzle-orm/mysql2'
import mysql from 'mysql2/promise'

@Global()
@Module({})
export class DrizzleMySqlModule extends ConfigurableModuleClass {
  static forRoot(options: typeof OPTIONS_TYPE): DynamicModule {
    const { providers = [], exports = [], ...props } = super.forRoot(options)
    return {
      ...props,
      providers: [
        ...providers,
        {
          provide: options?.tag || 'default',
          useFactory: async () => {
            if (options.mysql.connection === 'client') {
              const client = await mysql.createConnection(options.mysql.config as any)
              return drizzle(client, options?.config)
            }
            const pool = mysql.createPool(options.mysql.config as any)
            return drizzle(pool, options?.config)
          }
        }
      ],
      exports: [...exports, options?.tag || 'default']
    }
  }
  static forRootAsync(options: typeof ASYNC_OPTIONS_TYPE): DynamicModule {
    const { providers = [], exports = [], ...props } = super.forRootAsync(options)
    return {
      ...props,
      providers: [
        ...providers,
        {
          provide: options?.tag || 'default',
          useFactory: async (option: DrizzleMySqlConfig) => {
            if (option.mysql.connection === 'client') {
              const client = await mysql.createConnection(option.mysql.config as any)
              return drizzle(client, option?.config)
            }
            const pool = mysql.createPool(option.mysql.config as any)
            return drizzle(pool, option?.config)
          },
          inject: [MODULE_OPTIONS_TOKEN]
        }
      ],
      exports: [...exports, options?.tag || 'default']
    }
  }
}
