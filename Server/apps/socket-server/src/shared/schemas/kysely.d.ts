import { TransactionalAdapterKysely } from '@nestjs-cls/transactional-adapter-kysely'
import { Kyselify } from 'drizzle-orm/kysely'

export interface DATABASE {
  matches: Kyselify<typeof matches>
  boards: Kyselify<typeof boards>
  arenas: Kyselify<typeof arenas>
}

export type MyKyselyAdapter = TransactionalAdapterKysely<DATABASE>
