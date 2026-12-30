import { TeamMemberNoFoundException, TeamNoFoundException } from '../../../shared/exception/exceptions'
import { TeamMemberFactory } from '../../domain/factory/team-member.factory'
import { TeamFactory } from '../../domain/factory/team.factory'
import { TeamMemberRepo } from '../../domain/port/team-member.repo'
import { TeamRepo } from '../../domain/port/team.repo'
import { JoinTeamService } from '../../domain/service/join-team.service'
import { QuitTeamService } from '../../domain/service/quit-team.service'
import { RemoveMemberService } from '../../domain/service/remove-member.service'
import { Transactional } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class TeamService {
  constructor(
    @Inject(TeamRepo) private readonly teamRepo: TeamRepo,
    @Inject(TeamMemberRepo) private readonly teamMemberRepo: TeamMemberRepo,
    private readonly teamFactory: TeamFactory,
    private readonly teamMemberFactory: TeamMemberFactory,
    private readonly joinTeamService: JoinTeamService,
    private readonly quitTeamService: QuitTeamService,
    private readonly removeMemberService: RemoveMemberService
  ) {}

  @Transactional()
  public async createTeam(
    userId: string,
    props: {
      name: string
      description: string
      logo: string
      clubName: string | null
    }
  ) {
    const newTeam = await this.teamFactory.create(userId, props)
    const newMember = await this.teamMemberFactory.createOwner(newTeam.id.value, userId)
    await this.teamRepo.save(newTeam)
    await this.teamMemberRepo.save(newMember)
  }

  @Transactional()
  public async createInvite(userId: string, teamId: string) {
    const team = await this.teamRepo.getTeamByIdAndOwnerId(teamId, userId)
    if (!team) throw new TeamNoFoundException()
    team.makeInviteActive()
    await this.teamRepo.save(team)
    return team.invite
  }

  @Transactional()
  public async joinTeam(userId: string, teamId: string, inviteCode: string) {
    const team = await this.teamRepo.getTeamById(teamId)
    if (!team) throw new TeamNoFoundException()
    const member = await this.teamMemberFactory.createMember(teamId, userId)
    if (await this.joinTeamService.couldJoin(team, member, inviteCode)) {
      await this.teamMemberRepo.save(member)
    }
  }

  @Transactional()
  public async removeMember(userId: string, teamId: string, memberId: string) {
    const team = await this.teamRepo.getTeamByIdAndOwnerId(teamId, userId)
    if (!team) throw new TeamNoFoundException()
    const member = await this.teamMemberRepo.getTeamMemberById(memberId)
    if (!member) throw new TeamMemberNoFoundException()
    if (await this.removeMemberService.couldRemove(team, member)) {
      await this.teamMemberRepo.delete(member)
    }
  }

  @Transactional()
  public async quitTeam(userId: string, teamId: string) {
    const member = await this.teamMemberRepo.getTeamMemberByUserIdAndTeamId(userId, teamId)
    if (!member) throw new TeamMemberNoFoundException()
    const team = await this.teamRepo.getTeamById(teamId)
    if (!team) throw new TeamNoFoundException()
    if (await this.quitTeamService.couldQuit(member, team)) {
      await this.teamMemberRepo.delete(member)
    }
  }

  @Transactional()
  public async updateTeam(
    userId: string,
    teamId: string,
    props: {
      name: string
      description: string
      logo: string
      clubName: string | null
    }
  ) {
    const team = await this.teamRepo.getTeamByIdAndOwnerId(teamId, userId)
    if (!team) throw new TeamNoFoundException()
    team.changeNameTo(props.name)
    team.changeDescriptionTo(props.description)
    team.changeLogoTo(props.logo)
    team.changeClubNameTo(props.clubName)
    await this.teamRepo.save(team)
  }
}
