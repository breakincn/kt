import ID from '../../shared/ddd/value-objects/identifier.vo'
import { OfficiatingPreflightService } from './officiating-preflight.service'
import { OfficiatingStore } from '../infrastructure/officiating.store'
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { Transactional } from '@nestjs-cls/transactional'

export interface OfficiatingActor {
  userId: string
  tenantId: string
}

@Injectable()
export class OfficiatingPublicationService {
  constructor(
    private readonly store: OfficiatingStore,
    private readonly preflight: OfficiatingPreflightService
  ) {}

  private requireTenant(actor: OfficiatingActor): string {
    if (!actor.tenantId) throw new BadRequestException('当前账号未关联租户')
    return actor.tenantId
  }

  async getAdminSetup(actor: OfficiatingActor, matchId: string) {
    const tenantId = this.requireTenant(actor)
    const match = await this.store.getMatchForTenant(matchId, tenantId)
    if (!match) throw new NotFoundException('赛事不存在或无权访问')
    const events = await this.store.getEventsOfMatch(matchId, tenantId)
    const eventViews = []
    for (const event of events) {
      const phases = await this.store.getPhasesOfEvent(event.id)
      eventViews.push({ ...event, phases })
    }
    const staff = await this.preflight.getEligibleStaff(tenantId, matchId)
    const publications = await this.store.getPublicationsOfMatch(matchId, tenantId)
    return {
      match,
      events: eventViews,
      staff,
      publications: publications.map((item) => ({
        id: item.id,
        battleId: item.battleId,
        battleSnapshot: item.battleSnapshot,
        status: item.status,
        version: item.version,
        judgeOfficialIds: item.judgeOfficialIds,
        ruleConfigId: item.ruleConfigId,
        judgeCount: item.judgeOfficialIds.length,
        firstSubmittedAt: item.firstSubmittedAt,
        publishedAt: item.publishedAt,
        updatedAt: item.updatedAt
      }))
    }
  }

  async getBattlesForPhase(actor: OfficiatingActor, phaseId: string) {
    const tenantId = this.requireTenant(actor)
    const phase = await this.store.getPhaseForTenant(phaseId, tenantId)
    if (!phase) throw new NotFoundException('阶段不存在或无权访问')
    const battles = await this.store.getBattlesForPublicationPicker(phaseId)
    return { phase, battles }
  }

  async preflightBattle(
    actor: OfficiatingActor,
    battleId: string,
    options: { ruleConfigId?: string | null; redBreakerId?: string | null } = {}
  ) {
    const tenantId = this.requireTenant(actor)
    return this.preflight.preflight(tenantId, battleId, options)
  }

  async getPublication(actor: OfficiatingActor, publicationId: string) {
    const tenantId = this.requireTenant(actor)
    const publication = await this.store.getPublicationById(publicationId)
    if (!publication || publication.tenantId !== tenantId) throw new NotFoundException('发布记录不存在')
    const tasks = await this.store.getTasksByPublication(publicationId)
    return { publication, tasks }
  }

  @Transactional()
  async saveDraft(
    actor: OfficiatingActor,
    input: {
      battleId: string
      judgeOfficialIds: string[]
      ruleConfigId?: string | null
      redBreakerId?: string | null
    }
  ) {
    const tenantId = this.requireTenant(actor)
    if (!input || typeof input.battleId !== 'string') throw new BadRequestException('缺少场次')
    if (!Array.isArray(input.judgeOfficialIds) || input.judgeOfficialIds.length === 0) {
      throw new BadRequestException('至少需要选择一名评分裁判')
    }
    const preflight = await this.preflight.preflight(tenantId, input.battleId, {
      ruleConfigId: input.ruleConfigId || null,
      redBreakerId: input.redBreakerId || null
    })
    if (preflight.blockers.length > 0) {
      throw new BadRequestException(preflight.blockers)
    }
    if (!preflight.snapshot || !preflight.rule || !preflight.fingerprint || !preflight.ruleHash) {
      throw new BadRequestException('场次信息不完整，无法保存发布草稿')
    }
    await this.preflight.validateRoster(tenantId, preflight.battle.matchId, input.judgeOfficialIds)
    await this.store.lockBattleRow(input.battleId)

    const existing = await this.store.lockPublicationByBattle(input.battleId)
    if (existing) {
      if (existing.status === 'published') throw new ConflictException('本场已经发布执裁任务')
      if (existing.firstSubmittedAt) throw new ConflictException('本场已有评分提交，不能重新保存草稿')
      await this.store.tx.deleteFrom('officiating_tasks').where('publicationId', '=', existing.id).execute()
      await this.store.tx
        .updateTable('officiating_publications')
        .set({
          matchId: preflight.battle.matchId,
          eventId: preflight.battle.eventId,
          phaseId: preflight.battle.phaseId,
          groupId: preflight.battle.groupId,
          battleSnapshot: preflight.snapshot as any,
          judgeOfficialIds: input.judgeOfficialIds as any,
          ruleConfig: preflight.rule as any,
          ruleSource: preflight.ruleSource as string,
          ruleConfigId: preflight.ruleConfigId,
          ruleHash: preflight.ruleHash,
          fingerprint: preflight.fingerprint,
          status: 'draft',
          version: existing.version + 1,
          publishedAt: null,
          cancelledAt: null,
          firstSubmittedAt: null,
          updatedAt: new Date()
        })
        .where('id', '=', existing.id)
        .execute()
      await this.audit(tenantId, existing.id, input.battleId, 'publication', existing.id, 'draft_saved', actor.userId)
      return this.getPublication(actor, existing.id)
    }

    const publicationId = ID.generate().value
    await this.store.tx
      .insertInto('officiating_publications')
      .values({
        id: publicationId,
        tenantId,
        matchId: preflight.battle.matchId,
        eventId: preflight.battle.eventId,
        phaseId: preflight.battle.phaseId,
        groupId: preflight.battle.groupId,
        battleId: input.battleId,
        battleSnapshot: preflight.snapshot as any,
        judgeOfficialIds: input.judgeOfficialIds as any,
        ruleConfig: preflight.rule as any,
        ruleSource: preflight.ruleSource as string,
        ruleConfigId: preflight.ruleConfigId,
        ruleHash: preflight.ruleHash,
        fingerprint: preflight.fingerprint,
        status: 'draft',
        version: 1,
        createdBy: actor.userId,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .execute()
    await this.audit(tenantId, publicationId, input.battleId, 'publication', publicationId, 'draft_created', actor.userId)
    return this.getPublication(actor, publicationId)
  }

  @Transactional()
  async publish(actor: OfficiatingActor, publicationId: string) {
    const tenantId = this.requireTenant(actor)
    const publication = await this.store.lockPublication(publicationId)
    if (!publication || publication.tenantId !== tenantId) throw new NotFoundException('发布记录不存在')
    if (publication.status === 'published') throw new ConflictException('本场已经发布')
    if (publication.firstSubmittedAt) throw new ConflictException('本场已有评分提交，不能重新发布')

    const live = await this.preflight.preflight(tenantId, publication.battleId, {
      ruleConfigId: publication.ruleSource === 'config' ? publication.ruleConfigId : null,
      redBreakerId: publication.battleSnapshot.redBreakerId
    })
    if (live.blockers.length > 0) throw new BadRequestException(live.blockers)
    if (live.fingerprint !== publication.fingerprint || live.ruleHash !== publication.ruleHash) {
      throw new ConflictException('赛程或评分规则已变化，请重新保存草稿后再发布')
    }
    const roster = await this.preflight.validateRoster(
      tenantId,
      publication.matchId,
      publication.judgeOfficialIds,
      { checkReviewers: true }
    )

    await this.store.tx.deleteFrom('officiating_tasks').where('publicationId', '=', publicationId).execute()
    for (let index = 0; index < roster.judges.length; index++) {
      const judge = roster.judges[index]
      const existingReferee = await this.store.tx
        .selectFrom('referees')
        .select(['id'])
        .where('battleId', '=', publication.battleId)
        .where('officialId', '=', judge.officialId)
        .executeTakeFirst()
      let refereeId = existingReferee?.id
      if (!refereeId) {
        refereeId = ID.generate().value
        await this.store.tx
          .insertInto('referees')
          .values({
            id: refereeId,
            officialId: judge.officialId,
            index,
            name: judge.name,
            avatar: '',
            battleId: publication.battleId
          })
          .execute()
      }
      await this.store.tx
        .insertInto('officiating_tasks')
        .values({
          id: ID.generate().value,
          publicationId,
          battleId: publication.battleId,
          officialId: judge.officialId,
          refereeId,
          userId: judge.userId,
          judgeName: judge.name,
          status: 'pending',
          currentRevision: 0,
          isAbsent: false,
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .execute()
    }

    await this.store.tx
      .updateTable('officiating_publications')
      .set({
        status: 'published',
        version: publication.version + 1,
        publishedAt: new Date(),
        cancelledAt: null,
        firstSubmittedAt: null,
        updatedAt: new Date()
      })
      .where('id', '=', publicationId)
      .execute()
    await this.audit(
      tenantId,
      publicationId,
      publication.battleId,
      'publication',
      publicationId,
      'published',
      actor.userId,
      undefined,
      { judgeOfficialIds: publication.judgeOfficialIds }
    )
    return this.getPublication(actor, publicationId)
  }

  @Transactional()
  async cancel(actor: OfficiatingActor, publicationId: string) {
    const tenantId = this.requireTenant(actor)
    const publication = await this.store.lockPublication(publicationId)
    if (!publication || publication.tenantId !== tenantId) throw new NotFoundException('发布记录不存在')
    if (publication.status === 'cancelled') return this.getPublication(actor, publicationId)
    if (publication.firstSubmittedAt) throw new ConflictException('已有评分提交，不能取消发布')
    await this.store.tx
      .updateTable('officiating_publications')
      .set({
        status: 'cancelled',
        cancelledAt: new Date(),
        updatedAt: new Date(),
        version: publication.version + 1
      })
      .where('id', '=', publicationId)
      .execute()
    await this.audit(
      tenantId,
      publicationId,
      publication.battleId,
      'publication',
      publicationId,
      'cancelled',
      actor.userId
    )
    return this.getPublication(actor, publicationId)
  }

  private async audit(
    tenantId: string,
    publicationId: string | null,
    battleId: string | null,
    entityType: string,
    entityId: string,
    action: string,
    actorUserId: string,
    reason?: string,
    payload?: Record<string, unknown>
  ) {
    await this.store.tx
      .insertInto('officiating_audit_logs')
      .values({
        id: ID.generate().value,
        tenantId,
        publicationId,
        battleId,
        entityType,
        entityId,
        action,
        actorUserId,
        reason: reason || null,
        payloadJson: (payload || null) as any,
        createdAt: new Date()
      })
      .execute()
  }
}
