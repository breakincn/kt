import { MatchNoFoundException, OfficialNoFoundException } from '../../../shared/exception/exceptions'
import { UserService } from '../../../user/application/service/user.service'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { IntroductionFactory } from '../../domain/factory/introduction.factory'
import { OfficialFactory } from '../../domain/factory/official.factory'
import { IntroductionRepo } from '../../domain/port/introduction.repo'
import { MatchRepo } from '../../domain/port/match.repo'
import { OfficialRepo } from '../../domain/port/official.repo'
import { IntroductionTypeEnum } from '../../types/introduction-type.enum'
import { OfficialFunctionTypeEnum } from '../../types/official-function-type.enum'
import { Transactional } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class OfficialService {
  constructor(
    @Inject(MatchRepo) private readonly matchRepo: MatchRepo,
    @Inject(OfficialRepo) private readonly officialRepo: OfficialRepo,
    @Inject(IntroductionRepo) private readonly introductionRepo: IntroductionRepo,
    private readonly officialFactory: OfficialFactory,
    private readonly userService: UserService,
    private readonly introductionFactory: IntroductionFactory
  ) {}

  @Transactional()
  public async createOfficial(
    tenantId: string,
    matchId: string,
    props: {
      name: string
      title: string | null
      type: OfficialFunctionTypeEnum
      country: string
      avatar: string | null
    }
  ) {
    const newUser = [
      OfficialFunctionTypeEnum.JUDGE,
      OfficialFunctionTypeEnum.HEAD_JUDGE,
      OfficialFunctionTypeEnum.CHAIR,
      OfficialFunctionTypeEnum.CALL_ROOM,
      OfficialFunctionTypeEnum.CHECK_IN
    ].includes(props.type)
      ? await this.userService.createOfficial({
            nickname: props.name,
            role: this.changeOfficialTypeToUserRoleType(props.type),
            tenantId
          })
        : null
    const newOfficial = await this.officialFactory.create(tenantId, matchId, {
      name: props.name,
      title: props.title,
      type: props.type,
      country: props.country,
      avatar: props.avatar,
      userId: newUser?.id.value ?? null
    })
    await this.officialRepo.save(newOfficial)
  }

  public async updateOfficial(
    tenantId: string,
    officialId: string,
    props: {
      name: string
      title: string | null
      country: string
      avatar: string | null
    }
  ) {
    const official = await this.officialRepo.getOfficialByIdAndTenantId(officialId, tenantId)
    if (!official) throw new OfficialNoFoundException()
    const match = await this.matchRepo.getMatchById(official.matchId.value)
    if (!match) throw new MatchNoFoundException()
    official.changeName(props.name)
    official.changeTitle(props.title)
    official.changeCountry(props.country)
    official.changeAvatar(props.avatar)
    await this.officialRepo.save(official)
  }

  public async deleteOfficial(tenantId: string, officialId: string) {
    const official = await this.officialRepo.getOfficialByIdAndTenantId(officialId, tenantId)
    if (!official) throw new OfficialNoFoundException()
    await this.officialRepo.delete(official)
  }

  public async changeIntroduction(tenantId: string, officialId: string, content: string) {
    const official = await this.officialRepo.getOfficialByIdAndTenantId(officialId, tenantId)
    if (!official) throw new OfficialNoFoundException()
    let introduction = await this.introductionRepo.getOfficialIntroductionByOwnerId(official.id.value)
    if (!introduction) {
      introduction = await this.introductionFactory.create({
        content: content ?? '',
        ownerId: official.id.value,
        type: IntroductionTypeEnum.OFFICIAL
      })
    }
    introduction.changeContent(content)
    await this.introductionRepo.save(introduction)
  }

  private changeOfficialTypeToUserRoleType(type: OfficialFunctionTypeEnum) {
    switch (type) {
      case OfficialFunctionTypeEnum.JUDGE:
        return UserRoleTypeEnum.JUDGE
      case OfficialFunctionTypeEnum.HEAD_JUDGE:
        return UserRoleTypeEnum.HEAD_JUDGE
      case OfficialFunctionTypeEnum.CHAIR:
        return UserRoleTypeEnum.CHAIR
      case OfficialFunctionTypeEnum.CALL_ROOM:
        return UserRoleTypeEnum.CALL_ROOM
      case OfficialFunctionTypeEnum.CHECK_IN:
        return UserRoleTypeEnum.CHECK_IN
      default:
        throw new Error('Invalid official type')
    }
  }
}
