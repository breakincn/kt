import { EventRepo } from '../../../manage/domain/port/event.repo'
import { QueryService } from '../../../query/query.service'
import { FormatFactory } from '../../domain/factory/format.factory'
import { FormatRepo } from '../../domain/repo/format.repo'
import { FormatManageService } from '../../domain/service/format-manage.service'
import { PhaseTypeEnum } from '../../type/phase-type.enum'
import { SchemaDTO } from '../../type/type.mapping'
import { Transactional } from '@nestjs-cls/transactional'
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common'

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
    if (!event) throw new NotFoundException('赛事项目不存在或无权访问')
    let format = await this.formatRepo.getFormatByEvent(event)
    if (!format) format = this.formatFactory.create(event)
    try {
      await this.formatManageService.updatePlans(format, plans)
    } catch (error) {
      // 领域层用普通 Error 表达规则违规，直接冒泡会变成 500，这里翻译成可读的 400
      throw new BadRequestException(FormatService.toReadableMessage(error))
    }
    await this.formatRepo.save(format)
  }

  public async getFormat(tenantId: string, eventId: string) {
    const event = await this.eventRepo.getEventByIdAndTenantId(eventId, tenantId)
    if (!event) throw new NotFoundException('赛事项目不存在或无权访问')
    const format = await this.queryService.getFormatByEventId(eventId)
    return format
  }

  private static toReadableMessage(error: unknown): string {
    const message = error instanceof Error ? error.message : ''
    switch (message) {
      case 'Event is running or finished, cannot generate phases':
        return '该赛事项目已开始或已结束，不能再修改赛制'
      case 'Phase not found':
        return '赛制中的阶段已不存在，请刷新页面后重试'
      case 'Invalid order of phases':
        return '阶段顺序不合法：海选/资格赛之后可接任意阶段，循环赛与淘汰赛之后只能接淘汰赛'
      case 'Invalid promotion':
        return '晋级人数不合法：需满足「上一阶段晋级人数」与「下一阶段参赛人数」的衔接规则（资格赛需逐轮减半，循环赛需 16 进 8，淘汰赛需为 2 的幂）'
      case 'Invalid step configs':
        return '淘汰赛层数需为 1~6 层'
      case 'Invalid onFloor':
        return '海选每组上场人数需为 1~5 人'
      case 'Invalid rounds, must be 1, 2 or 3':
        return '资格赛轮数只能是 1、2 或 3'
      case 'Invalid phase type':
        return '暂不支持该赛制类型（目前仅支持海选、资格赛、循环赛、淘汰赛）'
      case 'Invalid dimension type':
        return '评分类型只能是百分比（percentage）或投票（vote）'
      default:
        return message || '保存赛制失败'
    }
  }
}
