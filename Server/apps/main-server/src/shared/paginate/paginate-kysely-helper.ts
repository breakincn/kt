import { Paginate } from './paginate'
import { SelectQueryBuilder } from 'kysely'

export interface PageResult<O> {
  data: O[]
  pagination: {
    perPage: number
    currentPage: number
    total: number
    lastPage: number
  }
}

export async function executeWithPagination<O>(
  qb: SelectQueryBuilder<any, any, O>,
  paginate: Paginate
): Promise<PageResult<O>> {
  if (paginate) {
    const offset = paginate.perPage * (paginate.currentPage - 1)
    const limit = paginate.perPage
    const [res, total] = await Promise.all([
      qb.offset(offset).limit(limit).execute(),
      qb
        .clearSelect()
        .select((eb) => [eb.fn.countAll<number>().as('count')])
        .executeTakeFirstOrThrow()
    ])

    return {
      data: res,
      pagination: {
        perPage: limit,
        currentPage: offset / limit + 1,
        total: total.count,
        lastPage: Math.ceil(total.count / limit)
      }
    }
  } else {
    const [res, total] = await Promise.all([
      qb.execute(),
      qb
        .clearSelect()
        .select((eb) => [eb.fn.countAll<number>().as('count')])
        .executeTakeFirstOrThrow()
    ])

    return {
      data: res,
      pagination: {
        perPage: total.count,
        currentPage: 1,
        total: total.count,
        lastPage: 1
      }
    }
  }
}
