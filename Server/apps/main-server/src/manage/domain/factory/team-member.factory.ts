import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { AthleteNoFoundException } from '../../../shared/exception/exceptions'
import { TeamMember } from '../model/team-member.entity'
import { AthleteRepo } from '../port/athlete.repo'
import { Inject, Injectable } from '@nestjs/common'

class TeamMemberBuilder extends Factory<TeamMember> {
  constructor(entity: TeamMember, businessValidators: BusinessValidator[] = []) {
    super(entity, businessValidators)
  }
}

@Injectable()
export class TeamMemberFactory {
  constructor(@Inject(AthleteRepo) private readonly athleteRepo: AthleteRepo) {}

  static create(props: { id: string | null; teamId: string; athleteId: string; userId: string; isOwner: boolean }) {
    const teamMember = new TeamMember({
      id: props.id ? new ID(props.id) : ID.generate(),
      teamId: new ID(props.teamId),
      athleteId: new ID(props.athleteId),
      userId: new ID(props.userId),
      isOwner: props.isOwner
    })
    return teamMember
  }

  public async createOwner(teamId: string, userId: string) {
    const athlete = await this.athleteRepo.getAthleteByUserId(userId)
    if (!athlete) throw new AthleteNoFoundException()
    const newTeamMember = await TeamMemberFactory.create({
      id: null,
      teamId,
      athleteId: athlete.id.value,
      userId,
      isOwner: true
    })
    return new TeamMemberBuilder(newTeamMember).build()
  }

  public async createMember(teamId: string, userId: string) {
    const athlete = await this.athleteRepo.getAthleteByUserId(userId)
    if (!athlete) throw new AthleteNoFoundException()
    const newTeamMember = await TeamMemberFactory.create({
      id: null,
      teamId,
      athleteId: athlete.id.value,
      userId,
      isOwner: false
    })
    return new TeamMemberBuilder(newTeamMember).build()
  }
}
