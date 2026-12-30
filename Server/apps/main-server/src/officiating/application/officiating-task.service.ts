import ID from '../../shared/ddd/value-objects/identifier.vo'
import { OfficiatingPreflightService } from './officiating-preflight.service'
import { OfficiatingStore } from '../infrastructure/officiating.store'
import { JudgingRule } from '../domain/judging-rule'
import { BattleSnapshot } from '../domain/publication'
import { evaluateCard } from '../domain/scoring-engine'
import { sha256 } from '../domain/canonical-hash'
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { Transactional } from '@nestjs-cls/transactional'

export interface PlayerTaskActor {
  userId: string
}

type TaskWithPublication = NonNullable<
  Awaited<ReturnType<OfficiatingStore['getPublicationById']>>
> & {
  task: NonNullable<Awaited<ReturnType<OfficiatingStore['getTaskById']>>>
}

@Injectable()
export class OfficiatingTaskService {
  constructor(
    private readonly store: OfficiatingStore,
    private readonly preflight: OfficiatingPreflightService
  ) {}

  private async getOwnedTask(taskId: string, userId: string): Promise<TaskWithPublication> {
    const task = await this.store.getTaskById(taskId)
    if (!task || task.userId !== userId) throw new NotFoundException('任务不存在')
    const publication = await this.store.getPublicationById(task.publicationId)
    if (!publication) throw new NotFoundException('任务不存在')
    return Object.assign({}, publication, { task })
  }

  private async progressOfPublication(publicationId: string) {
    const tasks = await this.store.getTasksByPublication(publicationId)
    const active = tasks.filter((item) => !item.isAbsent)
    const submitted = active.filter((item) => item.status === 'submitted')
    return {
      total: active.length,
      submitted: submitted.length,
      absent: tasks.filter((item) => item.isAbsent).length,
      missingJudgeNames: active.filter((item) => item.status !== 'submitted').map((item) => item.judgeName)
    }
  }

  private stateOf(
    task: NonNullable<Awaited<ReturnType<OfficiatingStore['getTaskById']>>>,
    result: Awaited<ReturnType<OfficiatingStore['getLatestBattleResult']>>,
    latestCard: Awaited<ReturnType<OfficiatingStore['getLatestCard']>>
  ) {
    if (task.isAbsent) return 'absent'
    if (result && result.status === 'locked') return 'locked'
    if (result && result.status === 'confirmed') return 'confirmed'
    if (task.status === 'submitted') return 'submitted'
    if (latestCard && latestCard.status === 'returned') return 'returned'
    return 'pending'
  }

  async listMyTasks(userId: string) {
    const rows = await this.store.tx
      .selectFrom('officiating_tasks')
      .innerJoin('officiating_publications', 'officiating_publications.id', 'officiating_tasks.publicationId')
      .select([
        'officiating_tasks.id as taskId',
        'officiating_tasks.publicationId as publicationId',
        'officiating_tasks.battleId as battleId',
        'officiating_tasks.status as taskStatus',
        'officiating_tasks.isAbsent as isAbsent',
        'officiating_tasks.absenceReason as absenceReason',
        'officiating_tasks.currentRevision as currentRevision',
        'officiating_tasks.updatedAt as updatedAt',
        'officiating_publications.battleSnapshot as battleSnapshot',
        'officiating_publications.ruleConfig as ruleConfig',
        'officiating_publications.status as publicationStatus',
        'officiating_publications.tenantId as tenantId',
        'officiating_publications.fingerprint as fingerprint',
        'officiating_publications.matchId as matchId',
        'officiating_publications.phaseId as phaseId',
        'officiating_publications.groupId as groupId'
      ])
      .where('officiating_tasks.userId', '=', userId)
      .where('officiating_publications.status', '=', 'published')
      .orderBy('officiating_tasks.createdAt', 'desc')
      .limit(100)
      .execute()

    const items = []
    for (const row of rows) {
      const latestCard = await this.store.getLatestCardForUser(row.taskId, userId)
      const result = await this.store.getLatestBattleResult(row.battleId)
      const progress = await this.progressOfPublication(row.publicationId)
      const liveFingerprint = await this.preflight.liveFingerprint(
        row.battleSnapshot as BattleSnapshot,
        row.tenantId
      )
      const drift = liveFingerprint !== row.fingerprint
      const task = {
        id: row.taskId,
        isAbsent: row.isAbsent,
        status: row.taskStatus
      } as NonNullable<Awaited<ReturnType<OfficiatingStore['getTaskById']>>>
      const state = this.stateOf(task, result, latestCard)
      items.push({
        taskId: row.taskId,
        publicationId: row.publicationId,
        battleId: row.battleId,
        state,
        drift,
        snapshot: row.battleSnapshot,
        rule: row.ruleConfig,
        progress: { total: progress.total, submitted: progress.submitted, absent: progress.absent },
        resultStatus: result?.status || null,
        returnReason: latestCard?.status === 'returned' ? latestCard.returnReason : null,
        updatedAt: row.updatedAt,
        canScore:
          !drift &&
          row.taskStatus === 'pending' &&
          !row.isAbsent &&
          (!result || result.status === 'superseded')
      })
    }
    return items
  }

  async getTaskDetail(userId: string, taskId: string) {
    const { task, ...publication } = await this.getOwnedTask(taskId, userId)
    if (publication.status === 'cancelled' || publication.status === 'draft') {
      throw new NotFoundException('任务尚未发布或已取消')
    }
    const latestCard = await this.store.getLatestCardForUser(task.id, userId)
    const result = await this.store.getLatestBattleResult(publication.battleId)
    const progress = await this.progressOfPublication(publication.id)
    const snapshot = publication.battleSnapshot as BattleSnapshot
    const liveFingerprint = await this.preflight.liveFingerprint(snapshot, publication.tenantId)
    const drift = liveFingerprint !== publication.fingerprint
    const state = this.stateOf(task, result, latestCard)
    const rule = publication.ruleConfig as JudgingRule
    return {
      task: {
        id: task.id,
        state,
        isAbsent: task.isAbsent,
        absenceReason: task.absenceReason,
        currentRevision: task.currentRevision
      },
      publication: {
        id: publication.id,
        matchId: publication.matchId,
        phaseId: publication.phaseId,
        groupId: publication.groupId,
        status: publication.status,
        fingerprint: publication.fingerprint,
        ruleHash: publication.ruleHash,
        rule,
        snapshot
      },
      roundId: snapshot.roundId,
      progress: {
        total: progress.total,
        submitted: progress.submitted,
        absent: progress.absent
      },
      drift,
      blocks: drift ? ['赛程已发生变化，暂停提交，请联系裁判长'] : [],
      canScore:
        !drift &&
        task.status === 'pending' &&
        !task.isAbsent &&
        (!result || result.status === 'superseded'),
      latestCard: latestCard
        ? {
            id: latestCard.id,
            revision: latestCard.revision,
            status: latestCard.status,
            input: latestCard.inputJson,
            computed: latestCard.computedJson,
            returnReason: latestCard.returnReason,
            submittedAt: latestCard.submittedAt
          }
        : null,
      resultStatus: result?.status || null
    }
  }

  @Transactional()
  async submitCard(
    actor: PlayerTaskActor,
    taskId: string,
    input: { roundId?: string; input: unknown; idempotencyKey: string }
  ) {
    if (!input || typeof input.idempotencyKey !== 'string' || input.idempotencyKey.trim().length < 8) {
      throw new BadRequestException('缺少有效的幂等键')
    }
    const idempotencyKey = input.idempotencyKey.trim()
    const task = await this.store.tx
      .selectFrom('officiating_tasks')
      .selectAll()
      .where('id', '=', taskId)
      .forUpdate()
      .executeTakeFirst()
    if (!task || task.userId !== actor.userId) throw new ForbiddenException('无权提交该任务')
    const existingByKey = await this.store.getCardByTaskAndKey(task.id, idempotencyKey)
    if (existingByKey) {
      if (sha256(existingByKey.inputJson) !== sha256(input.input)) {
        throw new ConflictException('该幂等键已用于另一份评分内容')
      }
      return {
        taskId: task.id,
        revision: existingByKey.revision,
        status: existingByKey.status,
        computed: existingByKey.computedJson,
        submittedAt: existingByKey.submittedAt,
        idempotencyKey,
        idempotent: true
      }
    }

    const publication = await this.store.lockPublication(task.publicationId)
    if (!publication) throw new NotFoundException('发布记录不存在')
    if (publication.status !== 'published') throw new ConflictException('任务未发布或已取消')
    if (task.isAbsent) throw new ConflictException('本场已登记裁判缺席')
    if (task.status === 'submitted') throw new ConflictException('本场评分已提交；如需修改请联系裁判长退回')
    const result = await this.store.getLatestBattleResult(task.battleId)
    if (result && result.status === 'locked') throw new ConflictException('本场结果已锁定，只能通过更正流程修改')
    if (result && result.status === 'confirmed') throw new ConflictException('本场结果已确认，暂不能提交')

    const snapshot = publication.battleSnapshot as BattleSnapshot
    if (input.roundId && input.roundId !== snapshot.roundId) {
      throw new BadRequestException('只能提交当前评分轮次')
    }
    const liveFingerprint = await this.preflight.liveFingerprint(snapshot, publication.tenantId)
    if (liveFingerprint !== publication.fingerprint) {
      throw new ConflictException('赛程已发生变化，暂停提交，请联系裁判长')
    }

    const rule = publication.ruleConfig as JudgingRule
    let evaluated
    try {
      evaluated = evaluateCard(rule, this.preflight.contextFromSnapshot(snapshot), input.input)
    } catch (error) {
      throw new BadRequestException((error as Error).message)
    }
    const revision = task.currentRevision + 1
    const now = new Date()
    await this.store.tx
      .insertInto('officiating_score_cards')
      .values({
        id: ID.generate().value,
        taskId: task.id,
        publicationId: publication.id,
        battleId: task.battleId,
        roundId: snapshot.roundId,
        revision,
        status: 'submitted',
        inputJson: evaluated.input as any,
        computedJson: evaluated.computed as any,
        idempotencyKey,
        submittedByUserId: actor.userId,
        submittedAt: now,
        createdAt: now
      })
      .execute()
    await this.store.tx
      .updateTable('officiating_tasks')
      .set({ status: 'submitted', currentRevision: revision, updatedAt: now })
      .where('id', '=', task.id)
      .execute()
    const activeCorrection = await this.store.getActiveCorrectionByTask(task.id)
    if (activeCorrection && activeCorrection.status === 'approved') {
      await this.store.tx
        .updateTable('officiating_correction_cases')
        .set({ status: 'resubmitted', updatedAt: now })
        .where('id', '=', activeCorrection.id)
        .execute()
    }
    if (!publication.firstSubmittedAt) {
      await this.store.tx
        .updateTable('officiating_publications')
        .set({ firstSubmittedAt: now, updatedAt: now })
        .where('id', '=', publication.id)
        .execute()
    }
    await this.store.tx
      .insertInto('officiating_audit_logs')
      .values({
        id: ID.generate().value,
        tenantId: publication.tenantId,
        publicationId: publication.id,
        battleId: task.battleId,
        entityType: 'score_card',
        entityId: task.id,
        action: 'score_card_submitted',
        actorUserId: actor.userId,
        reason: null,
        payloadJson: { revision, idempotencyKey } as any,
        createdAt: now
      })
      .execute()
    return {
      taskId: task.id,
      revision,
      status: 'submitted',
      computed: evaluated.computed,
      submittedAt: now,
      idempotencyKey,
      idempotent: false
    }
  }
}
