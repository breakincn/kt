import ID from '../../shared/ddd/value-objects/identifier.vo'
import { RunningStatusEnum } from '../../battle/type/running-status.enum'
import { BattleSnapshot } from '../domain/publication'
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
type CorrectionRow = NonNullable<Awaited<ReturnType<OfficiatingStore['getCorrectionCaseById']>>>

export interface CorrectionActor {
  userId: string
  tenantId: string | null
}

@Injectable()
export class OfficiatingCorrectionService {
  constructor(
    private readonly store: OfficiatingStore,
    private readonly preflight: OfficiatingPreflightService
  ) {}

  private async loadPublication(publicationId: string): Promise<PublicationRow> {
    const publication = await this.store.getPublicationById(publicationId)
    if (!publication) throw new NotFoundException('发布记录不存在')
    return publication
  }

  private async requireMatchReviewer(actor: CorrectionActor, publication: PublicationRow) {
    if (!actor.tenantId || actor.tenantId !== publication.tenantId) {
      throw new ForbiddenException('无权操作该赛事执裁记录')
    }
    const assignment = await this.store.getReviewerAssignment(actor.userId, publication.matchId, publication.tenantId)
    if (
      !assignment ||
      assignment.isBlocked ||
      (assignment.userRole as string) !== (assignment.functionType as string) ||
      assignment.userTenantId !== publication.tenantId
    ) {
      throw new ForbiddenException('只有本赛事的裁判长或主评审可以复核更正')
    }
  }

  private async requireIndependentReviewer(actor: CorrectionActor, publication: PublicationRow) {
    await this.requireMatchReviewer(actor, publication)
    const ownTask = await this.store.getTaskOfUserOnPublication(publication.id, actor.userId)
    if (ownTask) throw new ForbiddenException('参与本场评分的裁判不能处理本场更正')
  }

  private async ensureNoDownstream(publication: PublicationRow) {
    const scopeKey = `${publication.phaseId}:${publication.groupId}`
    const latestRanking = await this.store.getLatestRankingSnapshot(scopeKey)
    if (latestRanking && latestRanking.status !== 'superseded') {
      throw new ConflictException('阶段排名已确认或锁定，不能更正本场结果')
    }
    const applied = await this.store.getAdvancementApplicationBySourceGroup(publication.groupId)
    if (applied) throw new ConflictException('该阶段晋级已应用，不能更正本场结果')
  }

  private async eligibleJudges(publication: PublicationRow) {
    const staff = await this.preflight.getEligibleStaff(publication.tenantId, publication.matchId)
    return staff.judges
  }

  private async buildViews(actor: CorrectionActor, publication: PublicationRow, rows: CorrectionRow[]) {
    const names = new Map(
      (await this.store.getUserBriefs(rows.flatMap((row) => [row.requestedByUserId, row.reviewedByUserId || '']))).map(
        (user) => [user.id, user.nickname || '']
      )
    )
    const ownTask = await this.store.getTaskOfUserOnPublication(publication.id, actor.userId)
    return rows.map((row) => ({
      id: row.id,
      publicationId: row.publicationId,
      taskId: row.taskId,
      status: row.status,
      reason: row.reason,
      targetOfficialId: row.targetOfficialId,
      targetJudgeName: row.targetJudgeName,
      replacementOfficialId: row.replacementOfficialId,
      replacementJudgeName: row.replacementJudgeName,
      requestedByUserId: row.requestedByUserId,
      requestedByName: names.get(row.requestedByUserId) || '',
      requestedAt: row.requestedAt,
      reviewedByUserId: row.reviewedByUserId,
      reviewedByName: row.reviewedByUserId ? names.get(row.reviewedByUserId) || '' : '',
      reviewedAt: row.reviewedAt,
      reviewNote: row.reviewNote,
      appliedAt: row.appliedAt,
      canApprove: row.status === 'requested' && row.requestedByUserId !== actor.userId && !ownTask
    }))
  }

  async listForPublication(actor: CorrectionActor, publication: PublicationRow) {
    await this.requireMatchReviewer(actor, publication)
    const rows = await this.store.getCorrectionCasesByPublication(publication.id)
    return this.buildViews(actor, publication, rows)
  }

  @Transactional()
  async request(
    actor: CorrectionActor,
    publicationId: string,
    input: { taskId: string; reason: string; replacementOfficialId?: string | null }
  ) {
    if (!input || typeof input.taskId !== 'string' || !input.taskId) {
      throw new BadRequestException('缺少要更正的裁判任务')
    }
    const reason = String(input.reason || '').trim()
    if (!reason) throw new BadRequestException('发起更正必须填写原因')
    const existingPublication = await this.loadPublication(publicationId)
    await this.requireIndependentReviewer(actor, existingPublication)
    const publication = await this.store.lockPublication(publicationId)
    if (!publication) throw new NotFoundException('发布记录不存在')
    if (publication.status !== 'published') throw new ConflictException('任务未发布或已取消')
    const latestResult = await this.store.getLatestBattleResult(publication.battleId)
    if (!latestResult || latestResult.status !== 'locked') {
      throw new ConflictException('只有已锁定的结果可以发起更正')
    }
    const activeCase = await this.store.lockActiveCorrectionByPublication(publication.id)
    if (activeCase) throw new ConflictException('本场已有进行中的更正案')
    await this.ensureNoDownstream(publication)

    const task = await this.store.getTaskById(input.taskId)
    if (!task || task.publicationId !== publication.id) throw new NotFoundException('裁判任务不存在')
    if (task.isAbsent || task.status !== 'submitted') throw new ConflictException('只有已提交评分卡的裁判任务可以更正')
    const activeCard = await this.store.getActiveCard(task.id)
    if (!activeCard) throw new ConflictException('未找到可更正的评分卡')

    const judges = await this.eligibleJudges(publication)
    const originalEligible = judges.find((item) => item.officialId === task.officialId)
    let replacement: (typeof judges)[number] | null = null
    if (input.replacementOfficialId) {
      if (input.replacementOfficialId === task.officialId) {
        throw new BadRequestException('替换裁判不能与原裁判相同')
      }
      replacement = judges.find((item) => item.officialId === input.replacementOfficialId) || null
      if (!replacement) throw new BadRequestException('替换裁判必须是本赛事有效裁判账号')
      const tasks = await this.store.getTasksByPublication(publication.id)
      if (tasks.some((item) => item.officialId === replacement?.officialId || item.userId === replacement?.userId)) {
        throw new ConflictException('替换裁判已经在本场任务名单中')
      }
    } else if (!originalEligible) {
      throw new BadRequestException('原裁判账号不可用，请指定替换裁判')
    }

    const now = new Date()
    const caseId = ID.generate().value
    await this.store.tx
      .insertInto('officiating_correction_cases')
      .values({
        id: caseId,
        tenantId: publication.tenantId,
        matchId: publication.matchId,
        publicationId: publication.id,
        battleId: publication.battleId,
        taskId: task.id,
        targetOfficialId: task.officialId,
        targetUserId: task.userId,
        targetJudgeName: task.judgeName,
        replacementOfficialId: replacement?.officialId || null,
        replacementUserId: replacement?.userId || null,
        replacementJudgeName: replacement?.name || null,
        status: 'requested',
        reason,
        requestedByUserId: actor.userId,
        requestedAt: now,
        createdAt: now,
        updatedAt: now
      })
      .execute()
    await this.store.tx
      .insertInto('officiating_audit_logs')
      .values({
        id: ID.generate().value,
        tenantId: publication.tenantId,
        publicationId: publication.id,
        battleId: publication.battleId,
        entityType: 'correction_case',
        entityId: caseId,
        action: 'correction_requested',
        actorUserId: actor.userId,
        reason,
        payloadJson: {
          taskId: task.id,
          targetJudgeName: task.judgeName,
          replacementOfficialId: replacement?.officialId || null,
          replacementJudgeName: replacement?.name || null
        } as any,
        createdAt: now
      })
      .execute()
    const created = await this.store.getCorrectionCaseById(caseId)
    const views = await this.buildViews(actor, publication, created ? [created] : [])
    return views[0] || null
  }

  @Transactional()
  async review(
    actor: CorrectionActor,
    caseId: string,
    input: { approve: boolean; note?: string }
  ) {
    if (!input || typeof input.approve !== 'boolean') throw new BadRequestException('缺少复核结论')
    const existing = await this.store.getCorrectionCaseById(caseId)
    if (!existing) throw new NotFoundException('更正案不存在')
    await this.store.tx
      .selectFrom('officiating_tasks')
      .selectAll()
      .where('id', '=', existing.taskId)
      .forUpdate()
      .executeTakeFirst()
    const publication = await this.store.lockPublication(existing.publicationId)
    if (!publication) throw new NotFoundException('发布记录不存在')
    await this.requireIndependentReviewer(actor, publication)
    if (publication.status !== 'published') throw new ConflictException('任务未发布或已取消')
    const correction = await this.store.lockCorrectionCase(caseId)
    if (!correction) throw new NotFoundException('更正案不存在')
    if (correction.publicationId !== publication.id) throw new ForbiddenException('更正案与发布记录不匹配')
    if (correction.requestedByUserId === actor.userId) {
      throw new ForbiddenException('更正案必须由另一名裁判长或主评审复核')
    }
    if (correction.status !== 'requested') throw new ConflictException('该更正案已经处理')
    const note = String(input.note || '').trim()
    const now = new Date()

    if (!input.approve) {
      await this.store.tx
        .updateTable('officiating_correction_cases')
        .set({
          status: 'rejected',
          reviewedByUserId: actor.userId,
          reviewedAt: now,
          reviewNote: note || null,
          updatedAt: now
        })
        .where('id', '=', correction.id)
        .execute()
      await this.store.tx
        .insertInto('officiating_audit_logs')
        .values({
          id: ID.generate().value,
          tenantId: publication.tenantId,
          publicationId: publication.id,
          battleId: publication.battleId,
          entityType: 'correction_case',
          entityId: correction.id,
          action: 'correction_rejected',
          actorUserId: actor.userId,
          reason: note || undefined,
          payloadJson: { taskId: correction.taskId } as any,
          createdAt: now
        })
        .execute()
      const rejected = await this.store.getCorrectionCaseById(correction.id)
      const views = await this.buildViews(actor, publication, rejected ? [rejected] : [])
      return views[0] || null
    }

    await this.ensureNoDownstream(publication)
    const latestResult = await this.store.getLatestBattleResult(publication.battleId)
    if (!latestResult || latestResult.status !== 'locked') {
      throw new ConflictException('本场结果已不是锁定状态，无法应用更正')
    }
    const task = await this.store.tx
      .selectFrom('officiating_tasks')
      .selectAll()
      .where('id', '=', correction.taskId)
      .forUpdate()
      .executeTakeFirst()
    if (!task || task.publicationId !== publication.id) throw new NotFoundException('裁判任务不存在')
    if (task.isAbsent || task.status !== 'submitted') throw new ConflictException('裁判任务当前不可更正')
    const activeCard = await this.store.getActiveCard(task.id)
    if (!activeCard) throw new ConflictException('未找到可退回的评分卡')

    const judges = await this.eligibleJudges(publication)
    let replacementRefereeId: string | null = null
    if (correction.replacementOfficialId) {
      const replacement = judges.find((item) => item.officialId === correction.replacementOfficialId)
      if (!replacement || replacement.userId !== correction.replacementUserId) {
        throw new BadRequestException('替换裁判账号已不可用，请驳回后重新发起')
      }
      const conflict = await this.store.tx
        .selectFrom('officiating_tasks')
        .select(['id'])
        .where('publicationId', '=', publication.id)
        .where('officialId', '=', replacement.officialId)
        .where('id', '!=', task.id)
        .executeTakeFirst()
      if (conflict) throw new ConflictException('替换裁判已经在本场任务名单中')
      const existingReferee = await this.store.tx
        .selectFrom('referees')
        .select(['id'])
        .where('battleId', '=', publication.battleId)
        .where('officialId', '=', replacement.officialId)
        .executeTakeFirst()
      if (existingReferee) {
        replacementRefereeId = existingReferee.id
      } else {
        replacementRefereeId = ID.generate().value
        await this.store.tx
          .insertInto('referees')
          .values({
            id: replacementRefereeId,
            officialId: replacement.officialId,
            index: 0,
            name: replacement.name,
            avatar: '',
            battleId: publication.battleId
          })
          .execute()
      }
    } else if (!judges.some((item) => item.officialId === task.officialId)) {
      throw new BadRequestException('原裁判账号已不可用，请驳回后重新发起替换裁判')
    }

    await this.store.tx
      .updateTable('officiating_score_cards')
      .set({
        status: 'returned',
        returnedByUserId: actor.userId,
        returnedAt: now,
        returnReason: ('更正：' + correction.reason).slice(0, 500)
      })
      .where('id', '=', activeCard.id)
      .execute()

    if (correction.replacementOfficialId) {
      await this.store.tx
        .updateTable('officiating_tasks')
        .set({
          officialId: correction.replacementOfficialId,
          userId: correction.replacementUserId as string,
          judgeName: correction.replacementJudgeName || '',
          refereeId: replacementRefereeId as string,
          status: 'pending',
          updatedAt: now
        })
        .where('id', '=', task.id)
        .execute()
    } else {
      await this.store.tx
        .updateTable('officiating_tasks')
        .set({ status: 'pending', updatedAt: now })
        .where('id', '=', task.id)
        .execute()
    }

    await this.store.tx
      .updateTable('officiating_battle_results')
      .set({ status: 'superseded' })
      .where('id', '=', latestResult.id)
      .execute()
    const snapshot = publication.battleSnapshot as BattleSnapshot
    await this.store.tx
      .updateTable('battles')
      .set({ status: RunningStatusEnum.RUNNING, summaries: [] as any, endAt: null })
      .where('id', '=', publication.battleId)
      .execute()
    await this.store.tx
      .updateTable('rounds')
      .set({ summaries: [] as any })
      .where('id', '=', snapshot.roundId)
      .execute()
    const referees = await this.store.getRefereesOfBattle(publication.battleId)
    if (referees.length > 0) {
      await this.store.tx
        .deleteFrom('gradings')
        .where('roundId', '=', snapshot.roundId)
        .where(
          'refereeId',
          'in',
          referees.map((item) => item.id)
        )
        .execute()
    }

    await this.store.tx
      .updateTable('officiating_correction_cases')
      .set({
        status: 'approved',
        replacementRefereeId,
        reviewedByUserId: actor.userId,
        reviewedAt: now,
        reviewNote: note || null,
        updatedAt: now
      })
      .where('id', '=', correction.id)
      .execute()
    await this.store.tx
      .insertInto('officiating_audit_logs')
      .values({
        id: ID.generate().value,
        tenantId: publication.tenantId,
        publicationId: publication.id,
        battleId: publication.battleId,
        entityType: 'correction_case',
        entityId: correction.id,
        action: 'correction_approved',
        actorUserId: actor.userId,
        reason: correction.reason,
        payloadJson: {
          taskId: correction.taskId,
          targetJudgeName: correction.targetJudgeName,
          replacementOfficialId: correction.replacementOfficialId,
          replacementJudgeName: correction.replacementJudgeName,
          supersededResultId: latestResult.id,
          supersededResultVersion: latestResult.version
        } as any,
        createdAt: now
      })
      .execute()
    const approved = await this.store.getCorrectionCaseById(correction.id)
    const views = await this.buildViews(actor, publication, approved ? [approved] : [])
    return views[0] || null
  }
}
