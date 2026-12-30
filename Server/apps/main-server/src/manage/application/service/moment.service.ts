import { MomentNoFoundException } from '../../../shared/exception/exceptions'
import { MomentFactory } from '../../domain/factory/moment.factory'
import { MomentRepo } from '../../domain/port/moment.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class MomentService {
  constructor(
    @Inject(MomentRepo) private readonly momentRepo: MomentRepo,
    private readonly momentFactory: MomentFactory
  ) {}

  public async addMoments(tenantId: string, matchId: string, moments: { momentUrl: string; description: string }[]) {
    const newMoments = await this.momentFactory.createMoments(tenantId, matchId, moments)
    await this.momentRepo.save(newMoments)
  }

  public async deleteMoments(tenantId: string, momentIds: string[]) {
    await this.momentRepo.deleteMomentsByIdsAndTenantId(momentIds, tenantId)
  }

  public async changeDescription(tenantId: string, momentId: string, descriptionContent: string | null) {
    const moment = await this.momentRepo.getMomentByIdAndTenantId(momentId, tenantId)
    if (!moment) throw new MomentNoFoundException()
    moment.changeDescriptionTo(descriptionContent)
    await this.momentRepo.save([moment])
  }
}
