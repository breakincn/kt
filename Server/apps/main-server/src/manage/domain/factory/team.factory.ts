import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import { Country } from '../../../shared/ddd/value-objects/country.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { Invite } from '../model/invite.vo'
import { Team } from '../model/team.entity'
import { Injectable } from '@nestjs/common'

class TeamBuilder extends Factory<Team> {
  constructor(entity: Team, businessValidators: BusinessValidator[] = []) {
    super(entity, businessValidators)
  }
}

@Injectable()
export class TeamFactory {
  constructor() {}

  static create(props: {
    id: string | null
    name: string
    description: string
    logo: string
    country: string | null
    clubName: string | null
    invite: { code: string; expireAt: Date } | null
    ownerUserId: string | null
  }) {
    const team = new Team({
      id: props.id ? new ID(props.id) : ID.generate(),
      name: new Text(props.name),
      description: new Text(props.description),
      logo: new Photo(props.logo),
      clubName: props.clubName ? new Text(props.clubName) : null,
      invite: props.invite ? new Invite(props.invite) : null,
      country: props.country ? new Country(props.country) : null,
      userId: props.ownerUserId ? new ID(props.ownerUserId) : null
    })
    return team
  }

  public async create(
    userId: string,
    props: {
      name: string
      description: string
      logo: string
      clubName: string | null
    }
  ) {
    const newTeam = TeamFactory.create({
      id: null,
      name: props.name,
      description: props.description,
      logo: props.logo,
      clubName: props.clubName,
      invite: null,
      country: null,
      ownerUserId: userId
    })
    return await new TeamBuilder(newTeam).build()
  }
}
