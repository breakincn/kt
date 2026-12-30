import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { Moment } from '../model/moment.entity'
import { MatchRepo } from '../port/match.repo'
import { Inject, Injectable } from '@nestjs/common'

class MomentsBuilder extends Factory<Moment[]> {
  constructor(moments: Moment[], validators: BusinessValidator[] = []) {
    super(moments, validators)
  }
}

@Injectable()
export class MomentFactory {
  constructor(@Inject(MatchRepo) private readonly matchRepo: MatchRepo) {}

  static create(props: {
    id: string | null
    urlOrPath: string
    description: string | null
    matchId: string
    tenantId: string
    createdAt: Date | null
  }) {
    const newMoment = new Moment({
      id: props.id ? new ID(props.id) : ID.generate(),
      photo: new Photo(props.urlOrPath),
      description: props.description ? new Text(props.description) : null,
      matchId: new ID(props.matchId),
      tenantId: new ID(props.tenantId),
      createdAt: props.createdAt
    })
    return newMoment
  }

  public async createMoments(
    tenantId: string,
    matchId: string,
    props: { momentUrl: string; description: string | null }[]
  ) {
    const matchOfTenant = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!matchOfTenant) throw new NoPermissionToAccessResourceException()
    const moments = props.map((props) =>
      MomentFactory.create({
        id: null,
        urlOrPath: props.momentUrl,
        description: props.description,
        matchId,
        tenantId,
        createdAt: null
      })
    )
    return new MomentsBuilder(moments).build()
  }
}
