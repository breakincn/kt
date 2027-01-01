import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { EventFactory } from '../../domain/factory/event.factory'
import { Event } from '../../domain/model/event.entity'
import { EventRepo } from '../../domain/port/event.repo'
import { DanceStyleEnum } from '../../types/dance-style.enum'
import { BadRequestException, Inject, Injectable } from '@nestjs/common'

export type EventBibNoSpec = { prefix: string | null; suffix: string | null; startNo: number; endNo: number }

@Injectable()
export class EventService {
  constructor(
    private readonly eventFactory: EventFactory,
    @Inject(EventRepo) private readonly eventRepo: EventRepo
  ) {}

  public async createEvent(
    tenantId: string,
    matchId: string,
    props: {
      name: string
      style: DanceStyleEnum
      bibNoSpec: EventBibNoSpec
      type: string
    }
  ) {
    const newEvent = await this.eventFactory.create(tenantId, matchId, props)
    await this.assertNameAvailable(newEvent.matchId.value, newEvent.name.content, null)
    await this.eventRepo.save(newEvent)
  }

  public async changeName(tenantId: string, eventId: string, name: string) {
    const event = await this.getOwnedEvent(tenantId, eventId)
    await this.assertNameAvailable(event.matchId.value, name, eventId)
    this.applyChange(() => event.changeNameTo(name))
    await this.eventRepo.save(event)
  }

  public async changeType(tenantId: string, eventId: string, type: string) {
    const event = await this.getOwnedEvent(tenantId, eventId)
    this.applyChange(() => event.changeTypeTo(type))
    await this.eventRepo.save(event)
  }

  public async changeStyle(tenantId: string, eventId: string, style: DanceStyleEnum) {
    const event = await this.getOwnedEvent(tenantId, eventId)
    this.applyChange(() => event.changeStyleTo(style))
    await this.eventRepo.save(event)
  }

  public async changeBibNoSpec(tenantId: string, eventId: string, bibNoSpec: EventBibNoSpec) {
    const event = await this.getOwnedEvent(tenantId, eventId)
    this.applyChange(() => event.changeBibNoSpecTo(bibNoSpec))
    await this.eventRepo.save(event)
  }

  /**
   * Web 后台「编辑项目」一次性提交名称 / 类型 / 舞种 / 号码牌规则。
   * 任一项不合法时整体不落库，避免出现改了一半的项目。
   */
  public async updateEvent(
    tenantId: string,
    eventId: string,
    props: { name: string; type: string; style: DanceStyleEnum; bibNoSpec: EventBibNoSpec }
  ) {
    const event = await this.getOwnedEvent(tenantId, eventId)
    await this.assertNameAvailable(event.matchId.value, props.name, eventId)
    this.applyChange(() => {
      event.changeNameTo(props.name)
      event.changeTypeTo(props.type)
      event.changeStyleTo(props.style)
      event.changeBibNoSpecTo(props.bibNoSpec)
    })
    await this.eventRepo.save(event)
  }

  public async deleteEvent(tenantId: string, eventId: string) {
    const event = await this.getOwnedEvent(tenantId, eventId)
    await this.eventRepo.delete(event)
  }

  private async getOwnedEvent(tenantId: string, eventId: string): Promise<Event> {
    const event = await this.eventRepo.getEventByIdAndTenantId(eventId, tenantId)
    if (!event) throw new NoPermissionToAccessResourceException()
    return event
  }

  /**
   * events 表对 (name, matchId) 建了唯一索引，而 repo.save 用的是
   * INSERT ... ON DUPLICATE KEY UPDATE —— 同名项目不会报错，而是直接把
   * 已有那一行覆盖掉（连 id 都会被改写）。因此这里必须先查重。
   */
  private async assertNameAvailable(matchId: string, name: string, selfId: string | null) {
    const trimmed = String(name || '').trim()
    if (!trimmed) throw new BadRequestException('项目名称不能为空')
    const eventsOfMatch = await this.eventRepo.getEventsByMatchId(matchId)
    const duplicated = eventsOfMatch.find(
      (event) => event.name.content === trimmed && event.id.value !== selfId
    )
    if (duplicated) throw new BadRequestException('同一赛事下已存在同名项目')
  }

  /** 领域层抛的是普通 Error，转成 400 才能在后台看到可读提示而不是 500 */
  private applyChange(mutate: () => void) {
    try {
      mutate()
    } catch (error) {
      throw new BadRequestException((error as Error).message)
    }
  }
}
