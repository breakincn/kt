import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { TeamMember } from '../../../../domain/model/team-member.entity'
import { Team } from '../../../../domain/model/team.entity'
import { TeamMemberRepo } from '../../../../domain/port/team-member.repo'
import { TeamMemberMapper } from '../mapper/team-member.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class TeamMemberRepoImpl implements TeamMemberRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async save(teamMember: TeamMember): Promise<void> {
    const po = TeamMemberMapper.toPO(teamMember)
    await this.txHost.tx.insertInto('team_members').values(po).onDuplicateKeyUpdate(po).execute()
  }

  public async delete(teamMember: TeamMember): Promise<void> {
    await this.txHost.tx
      .deleteFrom('team_members')
      .where('teamId', '=', teamMember.teamId.value)
      .where('athleteId', '=', teamMember.athleteId.value)
      .where('userId', '=', teamMember.userId.value)
      .execute()
  }

  public async getTeamMemberById(id: string): Promise<TeamMember | undefined> {
    const po = await this.txHost.tx.selectFrom('team_members').selectAll().where('id', '=', id).executeTakeFirst()
    if (!po) return undefined
    return TeamMemberMapper.toEntity(po)
  }

  public async getTeamMemberByIdAndUserId(id: string, userId: string): Promise<TeamMember | undefined> {
    const po = await this.txHost.tx
      .selectFrom('team_members')
      .selectAll()
      .where('id', '=', id)
      .where('userId', '=', userId)
      .executeTakeFirst()
    if (!po) return undefined
    return TeamMemberMapper.toEntity(po)
  }

  public async getTeamMemberByUserIdAndTeamId(userId: string, teamId: string): Promise<TeamMember | undefined> {
    const po = await this.txHost.tx
      .selectFrom('team_members')
      .selectAll()
      .where('userId', '=', userId)
      .where('teamId', '=', teamId)
      .executeTakeFirst()
    if (!po) return undefined
    return TeamMemberMapper.toEntity(po)
  }

  public async isMemberExistsInTeam(team: Team, member: TeamMember): Promise<boolean> {
    const po = await this.txHost.tx
      .selectFrom('team_members')
      .selectAll()
      .where('teamId', '=', team.id.value)
      .where('userId', '=', member.userId.value)
      .where('athleteId', '=', member.athleteId.value)
      .executeTakeFirst()
    return !!po
  }
}
