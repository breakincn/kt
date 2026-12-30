import { EventRepo } from '../../../manage/domain/port/event.repo'
import { QueryService } from '../../../query/query.service'
import { FormatFactory } from '../../domain/factory/format.factory'
import { FormatRepo } from '../../domain/repo/format.repo'
import { FormatManageService } from '../../domain/service/format-manage.service'
import { PhaseTypeEnum } from '../../type/phase-type.enum'
import { SchemaDTO } from '../../type/type.mapping'
import { Transactional } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class FormatService {
  constructor(
    @Inject(EventRepo) private readonly eventRepo: EventRepo,
    @Inject(FormatRepo) private readonly formatRepo: FormatRepo,
    private readonly formatFactory: FormatFactory,
    private readonly formatManageService: FormatManageService,
    private readonly queryService: QueryService
  ) {}

  @Transactional()
  public async createOrModifyFormat(
    tenantId: string,
    eventId: string,
    plans: {
      id: string | null
      name: string
      type: PhaseTypeEnum
      schema: SchemaDTO
    }[]
  ) {
    const event = await this.eventRepo.getEventByIdAndTenantId(eventId, tenantId)
    if (!event) throw new Error('event not found')
    let format = await this.formatRepo.getFormatByEvent(event)
    if (!format) format = this.formatFactory.create(event)
    await this.formatManageService.updatePlans(format, plans)
    await this.formatRepo.save(format)
  }

  public async getFormat(tenantId: string, eventId: string) {
    const event = await this.eventRepo.getEventByIdAndTenantId(eventId, tenantId)
    if (!event) throw new Error('event not found')
    const format = await this.queryService.getFormatByEventId(eventId)
    return format
  }
}
