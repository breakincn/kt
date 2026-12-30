import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { TeamQueryRepo } from './team-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { jsonObjectFrom } from 'kysely/helpers/mysql'

@Injectable()
export class TeamQueryRepoImpl implements TeamQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getOwnerTeamsByUserId(userId: string) {
    const result = await this.txHost.tx.selectFrom('teams').selectAll().where('userId', '=', userId).execute()
    return result
  }

  public async getJoinedTeamsByUserId(userId: string) {
    const result = await this.txHost.tx
      .selectFrom('team_members')
      .select(['teamId'])
      .where('userId', '=', userId)
      .where('isOwner', '=', false)
      .execute()
    const teamIds = result.map((r) => r.teamId)
    if (teamIds.length === 0) return []
    const teams = await this.txHost.tx.selectFrom('teams').selectAll().where('id', 'in', teamIds).execute()
    return teams
  }

  public async getTeam(teamId: string) {
    const team = await this.txHost.tx.selectFrom('teams').selectAll().where('id', '=', teamId).executeTakeFirst()
    if (!team) return undefined
    const members = await this.txHost.tx
      .selectFrom('team_members')
      .select(['id', 'isOwner'])
      .select((eb) => [
        jsonObjectFrom(
          eb
            .selectFrom('users')
            .select(['id', 'nickname', 'avatarPath'])
            .whereRef('users.id', '=', 'team_members.userId')
        ).as('user')
      ])
      .select((eb) => [
        jsonObjectFrom(
          eb
            .selectFrom('athletes')
            .select(['id', 'nickname', 'country', 'artPhotoPath'])
            .whereRef('team_members.athleteId', '=', 'athletes.id')
        ).as('athlete')
      ])
      .select((eb) => [
        jsonObjectFrom(
          eb
            .selectFrom('cards')
            .select(['name', 'phone', 'idCard', 'idCardPhoto', 'insurance', 'emergency'])
            .whereRef('team_members.userId', '=', 'cards.userId')
        ).as('card')
      ])
      .where('teamId', '=', teamId)
      .execute()
    return {
      ...team,
      members: members
    }
  }
}
