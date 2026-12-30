import { TransactionalAdapter } from '@nestjs-cls/transactional'
import { MySql2Database } from 'drizzle-orm/mysql2'
import { MySqlTransactionConfig } from 'drizzle-orm/mysql-core'

export interface DrizzleTransactionalAdapterOptions {
  drizzleInstanceToken: string
}

export class TransactionalAdapterDrizzle<TSchema extends Record<string, unknown>>
  implements
    TransactionalAdapter<MySql2Database<TSchema>, MySql2Database<TSchema>, MySqlTransactionConfig>
{
  connectionToken: string

  constructor(options: DrizzleTransactionalAdapterOptions) {
    this.connectionToken = options.drizzleInstanceToken
  }

  optionsFactory = (drizzleInstance: MySql2Database<TSchema>) => ({
    wrapWithTransaction: async (
      options: MySqlTransactionConfig,
      fn: (...args: any[]) => Promise<any>,
      setClient: (client?: MySql2Database<TSchema>) => void
    ) => {
      return drizzleInstance.transaction((trx) => {
        setClient(trx)
        return fn()
      }, options)
    },
    getFallbackInstance: () => drizzleInstance
  })
}
