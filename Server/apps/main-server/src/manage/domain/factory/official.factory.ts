import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import { Country } from '../../../shared/ddd/value-objects/country.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { OfficialFunctionTypeEnum } from '../../types/official-function-type.enum'
import { OfficialFunctionType } from '../model/enum-type-vo/official-function-type.vo'
import { Official } from '../model/official.entity'
import { MatchRepo } from '../port/match.repo'
import { Inject, Injectable } from '@nestjs/common'

class OfficialBuilder extends Factory<Official> {
  constructor(entity: Official, validators: BusinessValidator[] = []) {
    super(entity, validators)
  }
}

@Injectable()
export class OfficialFactory {
  constructor(@Inject(MatchRepo) private readonly matchRepo: MatchRepo) {}

  static create(props: {
    id: string | null
    name: string
    title: string | null
    type: OfficialFunctionTypeEnum
    country: string
    pathOrUrl: string | null
    matchId: string
    tenantId: string
    userId: string | null
  }) {
    const newOfficial = new Official({
      id: props.id ? new ID(props.id) : ID.generate(),
      name: new Text(props.name),
      title: props.title ? new Text(props.title) : null,
      functionType: new OfficialFunctionType(props.type),
      country: new Country(props.country),
      avatar: props.pathOrUrl ? new Photo(props.pathOrUrl) : null,
      matchId: new ID(props.matchId),
      tenantId: new ID(props.tenantId),
      userId: props.userId ? new ID(props.userId) : null
    })
    return newOfficial
  }

  async create(
    tenantId: string,
    matchId: string,
    props: {
      name: string
      title: string | null
      type: OfficialFunctionTypeEnum
      country: string
      avatar: string | null
      userId: string | null
    }
  ) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new NoPermissionToAccessResourceException()
    const newOfficial = OfficialFactory.create({
      id: null,
      name: props.name,
      title: props.title,
      type: props.type,
      country: props.country,
      pathOrUrl: props.avatar,
      matchId: match.id.value,
      tenantId: match.tenantId.value,
      userId: props.userId
    })
    return new OfficialBuilder(newOfficial).build()
  }
}
