import { Expression, RawBuilder, sql } from 'kysely'

export function json<T>(value: T): RawBuilder<T> {
  return sql`CAST(${JSON.stringify(value)} AS JSON)`
}

export function values<T>(expr: Expression<T>) {
  return sql<T>`VALUES(${expr})`
}
