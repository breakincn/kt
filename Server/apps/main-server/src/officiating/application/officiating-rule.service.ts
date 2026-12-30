import { JudgingRule, validateJudgingRule } from '../domain/judging-rule'
import { OfficiatingStore } from '../infrastructure/officiating.store'
import { OfficiatingActor } from './officiating-publication.service'
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'

@Injectable()
export class OfficiatingRuleService {
  constructor(private readonly store: OfficiatingStore) {}

  private requireTenant(actor: OfficiatingActor): string {
    if (!actor.tenantId) throw new BadRequestException('当前账号未关联租户')
    return actor.tenantId
  }

  async list(actor: OfficiatingActor, eventId: string) {
    const tenantId = this.requireTenant(actor)
    const event = await this.store.getEventForTenant(eventId, tenantId)
    if (!event) throw new NotFoundException('赛项不存在或无权访问')
    return this.store.getRuleConfigsByEvent(eventId, tenantId)
  }

  async create(
    actor: OfficiatingActor,
    input: { eventId: string; phaseId?: string | null; name: string; config: JudgingRule }
  ) {
    const tenantId = this.requireTenant(actor)
    if (!input || typeof input.eventId !== 'string') throw new BadRequestException('缺少赛项')
    if (!input.name || !input.name.trim()) throw new BadRequestException('缺少规则名称')
    const event = await this.store.getEventForTenant(input.eventId, tenantId)
    if (!event) throw new NotFoundException('赛项不存在或无权访问')
    if (input.phaseId) {
      const phases = await this.store.getPhasesOfEvent(input.eventId)
      if (!phases.some((item) => item.id === input.phaseId)) {
        throw new BadRequestException('评分阶段不属于该赛项')
      }
    }
    const blockers = validateJudgingRule(input.config)
    if (blockers.length > 0) throw new BadRequestException(blockers.map((item) => item.message))
    const version = await this.store.getNextRuleVersion(input.eventId, tenantId)
    const id = await this.store.createRuleConfig({
      tenantId,
      eventId: input.eventId,
      phaseId: input.phaseId || null,
      name: input.name.trim(),
      config: input.config,
      version,
      createdBy: actor.userId
    })
    return { id, version, name: input.name.trim(), config: input.config }
  }
}
