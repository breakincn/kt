import { DateTimeSpan } from '../../../shared/ddd/value-objects/date-time-span.vo'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { IntroductionFactory } from '../../domain/factory/introduction.factory'
import { SeasonFactory } from '../../domain/factory/season.factory'
import { IntroductionRepo } from '../../domain/port/introduction.repo'
import { SeasonRepo } from '../../domain/port/season.repo'
import { IntroductionTypeEnum } from '../../types/introduction-type.enum'
import { Transactional } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class SeasonService {
  constructor(
    @Inject(SeasonRepo) private readonly seasonRepo: SeasonRepo,
    @Inject(IntroductionRepo) private readonly introductionRepo: IntroductionRepo,
    private readonly seasonFactory: SeasonFactory,
    private readonly introductionFactory: IntroductionFactory
  ) {}

  @Transactional()
  async createSeason(
    tenantId: string,
    props: { name: string; logo: string | null; visual: string | null; startFrom: Date; endAt: Date }
  ) {
    const newSeason = await this.seasonFactory.createSeason(tenantId, {
      name: props.name,
      logoUrl: props.logo ?? null,
      visualUrl: props.visual ?? null,
      startFrom: props.startFrom,
      endAt: props.endAt
    })
    await this.seasonRepo.save(newSeason)
  }

  @Transactional()
  async updateSeason(
    tenantId: string,
    seasonId: string,
    props: { name: string; logo: string | null; visual: string | null; startFrom: Date; endAt: Date }
  ) {
    const mySeason = await this.seasonRepo.getSeasonByIdAndTenantId(seasonId, tenantId)
    if (!mySeason) throw new NoPermissionToAccessResourceException()
    mySeason.name = new Text(props.name)
    mySeason.logo = props.logo ? new Photo(props.logo) : null
    mySeason.visual = props.visual ? new Photo(props.visual) : null
    mySeason.seasonDate = new DateTimeSpan(props.startFrom, props.endAt)
    await this.seasonRepo.save(mySeason)
  }

  @Transactional()
  async updateIntroduction(tenantId: string, seasonId: string, content: string) {
    const mySeason = await this.seasonRepo.getSeasonByIdAndTenantId(seasonId, tenantId)
    if (!mySeason) throw new NoPermissionToAccessResourceException()
    let introduction = await this.introductionRepo.getSeasonIntroductionByOwnerId(mySeason.id.value)
    if (!introduction) {
      introduction = await this.introductionFactory.create({
        content: content ?? '',
        ownerId: mySeason.id.value,
        type: IntroductionTypeEnum.SEASON
      })
    }
    introduction.changeContent(content)
    await this.introductionRepo.save(introduction)
  }

  @Transactional()
  async deleteSeason(tenantId: string, seasonId: string) {
    const mySeason = await this.seasonRepo.getSeasonByIdAndTenantId(seasonId, tenantId)
    if (!mySeason) throw new NoPermissionToAccessResourceException()
    await this.seasonRepo.delete(mySeason)
  }
}
