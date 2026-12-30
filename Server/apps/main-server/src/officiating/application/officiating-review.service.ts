import ID from '../../shared/ddd/value-objects/identifier.vo'
import { deductionTick, JudgingRule } from '../domain/judging-rule'
import { RunningStatusEnum } from '../../battle/type/running-status.enum'
import { BattleSnapshot } from '../domain/publication'
import { AggregatedResult, CardComputation, aggregateCards } from '../domain/scoring-engine'
import { OfficiatingCorrectionService } from './officiating-correction.service'
import { OfficiatingPreflightService } from './officiating-preflight.service'
import { OfficiatingStore } from '../infrastructure/officiating.store'
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { Transactional } from '@nestjs-cls/transactional'

type PublicationRow = NonNullable<Awaited<ReturnType<OfficiatingStore['getPublicationById']>>>
type TaskRow = NonNullable<Awaited<ReturnType<OfficiatingStore['getTaskById']>>>
type ResultRow = NonNullable<Awaited<ReturnType<OfficiatingStore['getLatestBattleResult']>>>
type ReviewActor = { userId: string; tenantId: string | null }

export interface EvaluationBlocker {
  code: string
  message: string
}

export interface StoredResult {
  ruleMode: string
  aggregate: AggregatedResult
  tieResolved: boolean
  tieDecision?: { winnerBreakerId: string | null; reason: string }
}

interface Evaluation {
  tasks: TaskRow[]
  taskCards: Map<string, Awaited<ReturnType<OfficiatingStore['getLatestCard']>>>
  activeCards: NonNullable<Awaited<ReturnType<OfficiatingStore['getActiveCard']>>>[]
  progress: { total: number; submitted: number; absent: number }
  blockers: EvaluationBlocker[]
  aggregate: AggregatedResult | null
  tie: boolean
  drift: boolean
}

@Injectable()
export class OfficiatingReviewService {
  constructor(
    private readonly store: OfficiatingStore,
    private readonly preflight: OfficiatingPreflightService,
    private readonly correctionService: OfficiatingCorrectionService
  ) {}

  private async loadPublication(publicationId: string): Promise<PublicationRow> {
    const publication = await this.store.getPublicationById(publicationId)
    if (!publication) throw new NotFoundException('发布记录不存在')
    return publication
  }

  private async lockPublication(publicationId: string): Promise<PublicationRow> {
    const publication = await this.store.lockPublication(publicationId)
    if (!publication) throw new NotFoundException('发布记录不存在')
    return publication
  }

  private async requireMatchReviewer(actor: ReviewActor, publication: PublicationRow) {
    if (!actor.tenantId || actor.tenantId !== publication.tenantId) {
      throw new ForbiddenException('无权查看该赛事执裁进度')
    }
    const assignment = await this.store.getReviewerAssignment(actor.userId, publication.matchId, publication.tenantId)
    if (
      !assignment ||
      assignment.isBlocked ||
      (assignment.userRole as string) !== (assignment.functionType as string) ||
      assignment.userTenantId !== publication.tenantId
    ) {
      throw new ForbiddenException('只有本赛事的裁判长或主评审可以操作')
    }
  }

  private async requireIndependentReviewer(actor: ReviewActor, publication: PublicationRow) {
    await this.requireMatchReviewer(actor, publication)
    const ownTask = await this.store.getTaskOfUserOnPublication(publication.id, actor.userId)
    if (ownTask) throw new ForbiddenException('参与本场评分的裁判不能退回、确认或锁定本场')
  }

  private async buildEvaluation(publication: PublicationRow): Promise<Evaluation> {
    const tasks = await this.store.getTasksByPublication(publication.id)
    const taskCards = new Map<string, Awaited<ReturnType<OfficiatingStore['getLatestCard']>>>()
    const activeCards: NonNullable<Awaited<ReturnType<OfficiatingStore['getActiveCard']>>>[] = []
    for (const task of tasks) {
      const latest = await this.store.getLatestCard(task.id)
      taskCards.set(task.id, latest)
      if (!task.isAbsent) {
        const active = await this.store.getActiveCard(task.id)
        if (active) activeCards.push(active)
      }
    }
    const activeTasks = tasks.filter((item) => !item.isAbsent)
    const snapshot = publication.battleSnapshot as BattleSnapshot
    const rule = publication.ruleConfig as JudgingRule
    const blockers: EvaluationBlocker[] = []
    const driftFingerprint = await this.preflight.liveFingerprint(snapshot, publication.tenantId)
    const drift = driftFingerprint !== publication.fingerprint
    if (publication.status !== 'published') blockers.push({ code: 'PUBLICATION_CLOSED', message: '任务未发布或已取消' })
    if (drift) blockers.push({ code: 'SCHEDULE_DRIFT', message: '赛程已发生变化，不能继续确认' })
    if (activeTasks.length === 0) blockers.push({ code: 'NO_JUDGES', message: '本场没有可计分的有效裁判' })
    if (activeCards.length < rule.minValidCards) {
      blockers.push({
        code: 'QUORUM',
        message: `有效评分卡不足，至少需要 ${rule.minValidCards} 张`
      })
    }
    const missing = activeTasks.filter((item) => item.status !== 'submitted')
    if (rule.requireAllCards && missing.length > 0) {
      blockers.push({
        code: 'MISSING_CARDS',
        message: `仍有裁判未提交：${missing.map((item) => item.judgeName).join('、')}`
      })
    }
    let aggregate: AggregatedResult | null = null
    let tie = false
    if (activeCards.length > 0 && activeCards.length >= rule.minValidCards) {
      try {
        aggregate = aggregateCards(
          rule,
          this.preflight.contextFromSnapshot(snapshot),
          activeCards.map((card) => card.computedJson as CardComputation)
        )
        tie = aggregate.outcome.tie
        if (tie && rule.mode !== 'audition') {
          blockers.push({ code: 'TIE_UNRESOLVED', message: '本场结果并列，需要裁判长裁决' })
        }
      } catch (error) {
        blockers.push({ code: 'AGGREGATION_FAILED', message: (error as Error).message })
      }
    }
    return {
      tasks,
      taskCards,
      activeCards,
      progress: {
        total: activeTasks.length,
        submitted: activeCards.length,
        absent: tasks.filter((item) => item.isAbsent).length
      },
      blockers,
      aggregate,
      tie,
      drift
    }
  }

  private taskView(task: TaskRow, card: Awaited<ReturnType<OfficiatingStore['getLatestCard']>>) {
    return {
      id: task.id,
      officialId: task.officialId,
      judgeName: task.judgeName,
      status: task.status,
      isAbsent: task.isAbsent,
      absenceReason: task.absenceReason,
      currentRevision: task.currentRevision,
      latestCard: card
        ? {
            id: card.id,
            revision: card.revision,
            status: card.status,
            input: card.inputJson,
            computed: card.computedJson,
            returnReason: card.returnReason,
            submittedAt: card.submittedAt
          }
        : null
    }
  }

  async getQueue(actor: ReviewActor, matchId?: string) {
    const assignments = await this.store.getStaffMatches(actor.userId)
    const reviewerMatches = assignments.filter((item) => {
      return (
        ['headJudge', 'chair'].includes(item.functionType) &&
        (!matchId || item.matchId === matchId) &&
        (!actor.tenantId || item.tenantId === actor.tenantId)
      )
    })
    const seen = new Set<string>()
    const items = []
    for (const assignment of reviewerMatches) {
      const key = `${assignment.matchId}:${assignment.tenantId}`
      if (seen.has(key)) continue
      seen.add(key)
      const publications = await this.store.getPublicationsOfMatch(assignment.matchId, assignment.tenantId)
      for (const publication of publications) {
        if (publication.status !== 'published') continue
        const evaluation = await this.buildEvaluation(publication)
        const latestResult = await this.store.getLatestBattleResult(publication.battleId)
        const ownTask = await this.store.getTaskOfUserOnPublication(publication.id, actor.userId)
        items.push({
          publicationId: publication.id,
          matchId: publication.matchId,
          matchName: assignment.matchName,
          battleId: publication.battleId,
          snapshot: publication.battleSnapshot,
          mode: publication.ruleConfig.mode,
          progress: evaluation.progress,
          blockers: evaluation.blockers,
          resultStatus: latestResult?.status || null,
          canReview: !ownTask,
          updatedAt: latestResult?.lockedAt || latestResult?.confirmedAt || publication.publishedAt
        })
      }
    }
    items.sort((a, b) => b.blockers.length - a.blockers.length)
    return items
  }

  async getPublicationDetail(actor: ReviewActor, publicationId: string) {
    const publication = await this.loadPublication(publicationId)
    await this.requireMatchReviewer(actor, publication)
    if (publication.status !== 'published') throw new NotFoundException('任务未发布或已取消')
    const evaluation = await this.buildEvaluation(publication)
    const latestResult = await this.store.getLatestBattleResult(publication.battleId)
    const ownTask = await this.store.getTaskOfUserOnPublication(publication.id, actor.userId)
    const corrections = await this.correctionService.listForPublication(actor, publication)
    const staff = await this.preflight.getEligibleStaff(publication.tenantId, publication.matchId)
    const usedOfficialIds = new Set(evaluation.tasks.map((item) => item.officialId))
    const usedUserIds = new Set(evaluation.tasks.map((item) => item.userId))
    const replacementJudges = staff.judges
      .filter((item) => !usedOfficialIds.has(item.officialId) && !usedUserIds.has(item.userId))
      .map((item) => ({ officialId: item.officialId, name: item.name }))
    return {
      publication: {
        id: publication.id,
        matchId: publication.matchId,
        phaseId: publication.phaseId,
        groupId: publication.groupId,
        battleId: publication.battleId,
        snapshot: publication.battleSnapshot,
        rule: publication.ruleConfig,
        ruleHash: publication.ruleHash,
        fingerprint: publication.fingerprint,
        status: publication.status
      },
      tasks: evaluation.tasks.map((task) => this.taskView(task, evaluation.taskCards.get(task.id))),
      progress: evaluation.progress,
      blockers: evaluation.blockers,
      preview: evaluation.aggregate,
      latestResult: latestResult
        ? {
            id: latestResult.id,
            version: latestResult.version,
            status: latestResult.status,
            result: latestResult.resultJson,
            confirmedBy: latestResult.confirmedBy,
            confirmedAt: latestResult.confirmedAt,
            lockedBy: latestResult.lockedBy,
            lockedAt: latestResult.lockedAt
          }
        : null,
      canReview: !ownTask,
      corrections,
      replacementJudges
    }
  }

  @Transactional()
  async returnTask(actor: ReviewActor, taskId: string, reason: string) {
    if (!reason || !reason.trim()) throw new BadRequestException('退回必须填写原因')
    const task = await this.store.tx
      .selectFrom('officiating_tasks')
      .selectAll()
      .where('id', '=', taskId)
      .forUpdate()
      .executeTakeFirst()
    if (!task) throw new NotFoundException('裁判任务不存在')
    const publication = await this.lockPublication(task.publicationId)
    await this.requireIndependentReviewer(actor, publication)
    if (publication.status !== 'published') throw new ConflictException('任务未发布或已取消')
    const result = await this.store.getLatestBattleResult(publication.battleId)
    if (result && result.status === 'locked') throw new ConflictException('本场结果已锁定，请走更正流程')
    if (task.status !== 'submitted') throw new ConflictException('该裁判当前没有已提交的评分卡')
    const activeCard = await this.store.getActiveCard(task.id)
    if (!activeCard) throw new ConflictException('未找到可退回的评分卡')
    const now = new Date()
    await this.store.tx
      .updateTable('officiating_score_cards')
      .set({ status: 'returned', returnedByUserId: actor.userId, returnedAt: now, returnReason: reason.trim() })
      .where('id', '=', activeCard.id)
      .execute()
    await this.store.tx
      .updateTable('officiating_tasks')
      .set({ status: 'pending', updatedAt: now })
      .where('id', '=', task.id)
      .execute()
    if (result && result.status === 'confirmed') {
      await this.store.tx
        .updateTable('officiating_battle_results')
        .set({ status: 'superseded' })
        .where('id', '=', result.id)
        .execute()
    }
    await this.audit(publication, task.battleId, 'score_card', task.id, 'returned', actor.userId, reason.trim(), {
      revision: activeCard.revision
    })
    return { taskId: task.id, status: 'pending' }
  }

  @Transactional()
  async setAbsence(actor: ReviewActor, taskId: string, input: { absent: boolean; reason?: string }) {
    if (!input || typeof input.absent !== 'boolean') throw new BadRequestException('缺少缺席状态')
    const task = await this.store.tx
      .selectFrom('officiating_tasks')
      .selectAll()
      .where('id', '=', taskId)
      .forUpdate()
      .executeTakeFirst()
    if (!task) throw new NotFoundException('裁判任务不存在')
    const publication = await this.lockPublication(task.publicationId)
    await this.requireIndependentReviewer(actor, publication)
    if (publication.status !== 'published') throw new ConflictException('任务未发布或已取消')
    const result = await this.store.getLatestBattleResult(publication.battleId)
    if (result && ['confirmed', 'locked'].includes(result.status)) {
      throw new ConflictException('结果已确认或锁定，不能再变更裁判缺席状态')
    }
    const rule = publication.ruleConfig as JudgingRule
    const allTasks = await this.store.getTasksByPublication(publication.id)
    if (input.absent) {
      if (!input.reason || !input.reason.trim()) throw new BadRequestException('记缺席必须填写原因')
      if (task.status === 'submitted') throw new ConflictException('请先退回该裁判已提交的评分')
      const remaining = allTasks.filter((item) => item.id !== task.id && !item.isAbsent).length
      if (remaining === 0 || remaining < rule.minValidCards) {
        throw new ConflictException(`记缺席后有效裁判不足 ${rule.minValidCards} 人`)
      }
    }
    const now = new Date()
    await this.store.tx
      .updateTable('officiating_tasks')
      .set(
        input.absent
          ? {
              isAbsent: true,
              status: 'absent',
              absenceReason: input.reason?.trim(),
              absentByUserId: actor.userId,
              absentAt: now,
              updatedAt: now
            }
          : {
              isAbsent: false,
              status: 'pending',
              absenceReason: null,
              absentByUserId: null,
              absentAt: null,
              updatedAt: now
            }
      )
      .where('id', '=', task.id)
      .execute()
    await this.audit(
      publication,
      task.battleId,
      'officiating_task',
      task.id,
      input.absent ? 'judge_absent' : 'judge_restored',
      actor.userId,
      input.reason?.trim()
    )
    return { taskId: task.id, isAbsent: input.absent }
  }

  @Transactional()
  async confirmBattle(
    actor: ReviewActor,
    publicationId: string,
    body: { tieDecision?: { winnerBreakerId: string | null; reason: string } } = {}
  ) {
    const publication = await this.lockPublication(publicationId)
    await this.requireIndependentReviewer(actor, publication)
    if (publication.status !== 'published') throw new ConflictException('任务未发布或已取消')
    const latest = await this.store.getLatestBattleResult(publication.battleId)
    if (latest && latest.status === 'locked') throw new ConflictException('本场结果已锁定')
    if (latest && latest.status === 'confirmed') throw new ConflictException('本场结果已经确认')
    const evaluation = await this.buildEvaluation(publication)
    const rule = publication.ruleConfig as JudgingRule
    const snapshot = publication.battleSnapshot as BattleSnapshot
    if (!evaluation.aggregate) throw new BadRequestException(evaluation.blockers.map((item) => item.message))

    const nonTieBlockers = evaluation.blockers.filter((item) => item.code !== 'TIE_UNRESOLVED')
    if (nonTieBlockers.length > 0) throw new BadRequestException(nonTieBlockers.map((item) => item.message))

    let tieResolved = false
    let tieDecision: { winnerBreakerId: string | null; reason: string } | undefined
    if (evaluation.tie && rule.mode !== 'audition') {
      const decision = body.tieDecision
      if (!decision || !decision.reason || !decision.reason.trim()) {
        throw new BadRequestException('本场结果并列，需要裁判长明确裁决并填写原因')
      }
      const allowedIds = snapshot.breakers.map((item) => item.breakerId)
      if (decision.winnerBreakerId !== null && !allowedIds.includes(decision.winnerBreakerId)) {
        throw new BadRequestException('并列裁决的胜者不属于本场')
      }
      if (decision.winnerBreakerId === null) {
        evaluation.aggregate.outcome = { winnerBreakerIds: [], tie: true }
        if (evaluation.aggregate.versus) evaluation.aggregate.versus.outcome = 'tie'
      } else {
        evaluation.aggregate.outcome = { winnerBreakerIds: [decision.winnerBreakerId], tie: false }
        if (evaluation.aggregate.versus) {
          evaluation.aggregate.versus.outcome =
            decision.winnerBreakerId === snapshot.redBreakerId ? 'red' : 'blue'
        }
      }
      tieResolved = true
      tieDecision = { winnerBreakerId: decision.winnerBreakerId, reason: decision.reason.trim() }
    } else if (body.tieDecision) {
      throw new BadRequestException('本场没有需要裁决的并列')
    }

    const resultJson: StoredResult = {
      ruleMode: rule.mode,
      aggregate: evaluation.aggregate,
      tieResolved,
      tieDecision
    }
    const version = (latest?.version || 0) + 1
    const now = new Date()
    const resultId = ID.generate().value
    await this.store.tx
      .insertInto('officiating_battle_results')
      .values({
        id: resultId,
        publicationId: publication.id,
        battleId: publication.battleId,
        version,
        status: 'confirmed',
        resultJson: resultJson as any,
        blockersJson: [],
        sourceCardIds: evaluation.activeCards.map((card) => card.id) as any,
        createdBy: actor.userId,
        createdAt: now,
        confirmedBy: actor.userId,
        confirmedAt: now
      })
      .execute()
    await this.audit(publication, publication.battleId, 'battle_result', resultId, 'confirmed', actor.userId, tieDecision?.reason, {
      version,
      sourceCardIds: evaluation.activeCards.map((card) => card.id)
    })
    return { resultId, version, status: 'confirmed', result: resultJson }
  }

  @Transactional()
  async lockBattle(actor: ReviewActor, publicationId: string) {
    const publication = await this.lockPublication(publicationId)
    await this.requireIndependentReviewer(actor, publication)
    if (publication.status !== 'published') throw new ConflictException('任务未发布或已取消')
    const result = await this.store.getLatestBattleResult(publication.battleId)
    if (!result) throw new ConflictException('本场结果尚未确认')
    if (result.status === 'locked') throw new ConflictException('本场结果已锁定')
    if (result.status !== 'confirmed') throw new ConflictException('本场结果已失效，请重新确认')
    const snapshot = publication.battleSnapshot as BattleSnapshot
    const liveFingerprint = await this.preflight.liveFingerprint(snapshot, publication.tenantId)
    if (liveFingerprint !== publication.fingerprint) throw new ConflictException('赛程已发生变化，不能锁定')
    const tasks = await this.store.getTasksByPublication(publication.id)
    const activeCards = []
    for (const task of tasks) {
      if (task.isAbsent) continue
      const card = await this.store.getActiveCard(task.id)
      if (!card) throw new ConflictException('评分卡已变化，请重新确认')
      activeCards.push(card)
    }
    const currentSourceIds = activeCards.map((card) => card.id).sort()
    const frozenSourceIds = [...(result.sourceCardIds as string[])].sort()
    if (currentSourceIds.length !== frozenSourceIds.length || currentSourceIds.some((id, index) => id !== frozenSourceIds[index])) {
      throw new ConflictException('评分卡已变化，请重新确认后再锁定')
    }
    const now = new Date()
    await this.store.tx
      .updateTable('officiating_battle_results')
      .set({ status: 'locked', lockedBy: actor.userId, lockedAt: now })
      .where('id', '=', result.id)
      .execute()
    await this.projectLockedResult(publication, result, tasks, activeCards, now)
    const activeCorrection = await this.store.getActiveCorrectionByPublication(publication.id)
    if (activeCorrection && activeCorrection.status === 'resubmitted') {
      await this.store.tx
        .updateTable('officiating_correction_cases')
        .set({ status: 'applied', appliedAt: now, updatedAt: now })
        .where('id', '=', activeCorrection.id)
        .execute()
    }
    await this.audit(publication, publication.battleId, 'battle_result', result.id, 'locked', actor.userId, undefined, {
      version: result.version
    })
    return { resultId: result.id, version: result.version, status: 'locked', lockedAt: now }
  }

  private async projectLockedResult(
    publication: PublicationRow,
    result: ResultRow,
    tasks: TaskRow[],
    activeCards: NonNullable<Awaited<ReturnType<OfficiatingStore['getActiveCard']>>>[],
    now: Date
  ) {
    const snapshot = publication.battleSnapshot as BattleSnapshot
    const rule = publication.ruleConfig as JudgingRule
    const stored = result.resultJson as unknown as StoredResult
    const aggregate = stored.aggregate
    const summaries = aggregate.rows.map((row) => ({
      breakerId: row.breakerId,
      score: rule.mode === 'vote' ? null : row.score,
      round: null,
      vote: rule.mode === 'vote' ? row.score : null
    }))
    await this.store.tx
      .updateTable('rounds')
      .set({ summaries: summaries as any })
      .where('id', '=', snapshot.roundId)
      .execute()
    await this.store.tx
      .updateTable('battles')
      .set({
        summaries: summaries as any,
        status: RunningStatusEnum.FINISHED,
        startFrom: publication.publishedAt || now,
        endAt: now
      })
      .where('id', '=', snapshot.battleId)
      .execute()

    if (rule.mode === 'vote') return
    for (let index = 0; index < activeCards.length; index++) {
      const card = activeCards[index]
      const task = tasks.find((item) => item.id === card.taskId)
      if (!task) continue
      const input = card.inputJson as any
      const ratings: { breakerId: string; details: { dimension: { name: string; value: number }; score: number }[] }[] = []
      if (rule.mode === 'audition') {
        for (const athlete of input.athletes || []) {
          ratings.push({
            breakerId: athlete.breakerId,
            details: rule.dimensions.map((dimension) => ({
              dimension: { name: dimension.name, value: dimension.weight },
              score: Number((Number(athlete.values[dimension.key] || 0) / rule.scale).toFixed(6))
            }))
          })
        }
      } else if (snapshot.redBreakerId && snapshot.blueBreakerId) {
        const redDetails: { dimension: { name: string; value: number }; score: number }[] = []
        const blueDetails: { dimension: { name: string; value: number }; score: number }[] = []
        for (const dimension of rule.dimensions) {
          const tick = Number(input.dimensions?.[dimension.key] || 0)
          redDetails.push({
            dimension: { name: dimension.name, value: dimension.weight },
            score: tick < 0 ? Number((Math.abs(tick) / rule.scale).toFixed(6)) : 0
          })
          blueDetails.push({
            dimension: { name: dimension.name, value: dimension.weight },
            score: tick > 0 ? Number((tick / rule.scale).toFixed(6)) : 0
          })
        }
        const redDeduction = deductionTick(rule, input.redDeduction)
        const blueDeduction = deductionTick(rule, input.blueDeduction)
        if (redDeduction > 0) {
          redDetails.push({ dimension: { name: '扣分', value: 0 }, score: -Number((redDeduction / rule.scale).toFixed(6)) })
        }
        if (blueDeduction > 0) {
          blueDetails.push({ dimension: { name: '扣分', value: 0 }, score: -Number((blueDeduction / rule.scale).toFixed(6)) })
        }
        ratings.push({ breakerId: snapshot.redBreakerId, details: redDetails })
        ratings.push({ breakerId: snapshot.blueBreakerId, details: blueDetails })
      }
      const updated = await this.store.tx
        .updateTable('gradings')
        .set({ ratings: ratings as any })
        .where('refereeId', '=', task.refereeId)
        .where('roundId', '=', snapshot.roundId)
        .executeTakeFirst()
      if (Number(updated.numUpdatedRows) === 0) {
        await this.store.tx
          .insertInto('gradings')
          .values({
            id: ID.generate().value,
            refereeId: task.refereeId,
            roundId: snapshot.roundId,
            ratings: ratings as any
          })
          .execute()
      }
    }
  }

  private async audit(
    publication: PublicationRow,
    battleId: string,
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
        tenantId: publication.tenantId,
        publicationId: publication.id,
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
