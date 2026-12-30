import { Paginate } from '../../shared/paginate/paginate'
import { executeWithPagination } from '../../shared/paginate/paginate-kysely-helper'
import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { MatchQueryRepo } from './match-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { jsonObjectFrom } from 'kysely/helpers/mysql'

@Injectable()
export class MatchQueryRepoImpl implements MatchQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getMatches(
    queryObject: {
      tenantId?: string
      seasonId?: string
      nameLike?: string
      startFrom?: Date
      endAt?: Date
    },
    paginateObject: Paginate
  ) {
    let query = this.txHost.tx
      .selectFrom('matches')
      .selectAll('matches')
      .select((eb) => [
        jsonObjectFrom(
          eb
            .selectFrom('seasons')
            .select(['seasons.id', 'seasons.name', 'seasons.logoPath', 'seasons.visualPath', 'seasons.createdAt'])
            .whereRef('seasons.id', '=', 'matches.seasonId')
        ).as('season')
      ])
      .orderBy('createdAt', 'desc')
    if (queryObject.tenantId) {
      query = query.where('tenantId', '=', queryObject.tenantId)
    }
    if (queryObject.seasonId) {
      query = query.where('seasonId', '=', queryObject.seasonId)
    }
    if (queryObject.nameLike) {
      query = query.where('name', 'like', `%${queryObject.nameLike}%`)
    }
    if (queryObject.startFrom) {
      query = query.where('competitionStartFrom', '=', queryObject.startFrom)
    }
    if (queryObject.endAt) {
      query = query.where('competitionEndAt', '=', queryObject.endAt)
    }
    const result = await executeWithPagination(query, paginateObject)
    return result
  }

  public async getMatchById(matchId: string) {
    const query = this.txHost.tx
      .selectFrom('matches')
      .selectAll('matches')
      .select((eb) => [
        jsonObjectFrom(
          eb
            .selectFrom('seasons')
            .select(['seasons.id', 'seasons.name', 'seasons.logoPath', 'seasons.visualPath', 'seasons.createdAt'])
            .whereRef('seasons.id', '=', 'matches.seasonId')
        ).as('season')
      ])
      .orderBy('createdAt', 'desc')
      .where('id', '=', matchId)

    const match = await query.executeTakeFirst()
    return match
  }
}
