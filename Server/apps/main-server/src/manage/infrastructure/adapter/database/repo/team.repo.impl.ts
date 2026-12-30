import { json } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Team } from '../../../../domain/model/team.entity'
import { TeamRepo } from '../../../../domain/port/team.repo'
import { TeamMapper } from '../mapper/team.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class TeamRepoImpl implements TeamRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async save(team: Team): Promise<void> {
    const po = TeamMapper.toPO(team)
    po.invite = json(po.invite) as any
    await this.txHost.tx.insertInto('teams').values(po).onDuplicateKeyUpdate(po).execute()
  }

  public async getTeamById(teamId: string): Promise<Team | undefined> {
    const po = await this.txHost.tx.selectFrom('teams').selectAll().where('id', '=', teamId).executeTakeFirst()
    if (!po) return undefined
    return TeamMapper.toEntity(po)
  }

  public async getTeamByIdAndOwnerId(teamId: string, ownerId: string): Promise<Team | undefined> {
    const po = await this.txHost.tx
      .selectFrom('teams')
      .selectAll()
      .where('id', '=', teamId)
      .where('userId', '=', ownerId)
      .executeTakeFirst()
    if (!po) return undefined
    return TeamMapper.toEntity(po)
  }
}
