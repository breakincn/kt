import ID from '../../shared/ddd/value-objects/identifier.vo'
import { sha256 } from '../domain/canonical-hash'
import { JudgingRule } from '../domain/judging-rule'
import { BattleSnapshot } from '../domain/publication'
import { AggregatedResult, TieDecision, computeRanking } from '../domain/scoring-engine'
import { OfficiatingStore } from '../infrastructure/officiating.store'
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { Transactional } from '@nestjs-cls/transactional'

interface RankingActor {
  userId: string
  tenantId: string | null
}

interface StoredResult {
  ruleMode: string
  aggregate: AggregatedResult
  tieResolved: boolean
}

@Injectable()
export class OfficiatingRankingService {
  constructor(private readonly store: OfficiatingStore) {}

  private async loadMeta(groupId: string) {
    const meta = await this.store.getGroupPhaseMeta(groupId)
    if (!meta) throw new NotFoundException('排名范围不存在')
    return meta
  }

  private async requireIndependentReviewer(actor: RankingActor, meta: NonNullable<Awaited<ReturnType<OfficiatingStore['getGroupPhaseMeta']>>>) {
    if (!actor.tenantId || actor.tenantId !== meta.tenantId) throw new ForbiddenException('无权操作该排名范围')
    const assignment = await this.store.getReviewerAssignment(actor.userId, meta.matchId, meta.tenantId)
    if (
      !assignment ||
      assignment.isBlocked ||
      (assignment.userRole as string) !== (assignment.functionType as string) ||
      assignment.userTenantId !== meta.tenantId
    ) {
      throw new ForbiddenException('只有本赛事的裁判长或主评审可以确认排名')
    }
    const hasScored = await this.store.hasTaskInGroup(meta.groupId, actor.userId)
    if (hasScored) throw new ForbiddenException('参与本范围评分的裁判不能确认或锁定排名')
  }

  private async buildRanking(groupId: string, decisions: TieDecision[]) {
    const meta = await this.loadMeta(groupId)
    if (!['selection', 'soloStandings'].includes(meta.phaseType)) {
      throw new BadRequestException('该赛制暂不支持自动排名，只能确认单场结果')
    }
    const battles = await this.store.getBattlesOfGroup(meta.phaseId, meta.groupId)
    const blockers: { code: string; message: string; breakerIds?: string[] }[] = []
    if (battles.length === 0) blockers.push({ code: 'NO_BATTLES', message: '该排名范围还没有场次' })
    const totals: { breakerId: string; exact: { num: string; den: string } }[] = []
    const people = new Map<string, { participantId: string; name: string; bibNo: string }>()
    const sourceResultVersions: Record<string, unknown>[] = []
    let rule: JudgingRule | null = null
    let ruleHash: string | null = null
    let battleCount = 0

    for (const battle of battles) {
      const publication = await this.store.getPublicationByBattle(battle.id)
      if (!publication || publication.status !== 'published') {
        blockers.push({
          code: 'BATTLE_NOT_PUBLISHED',
          message: `第 ${battle.index + 1} 场尚未发布执裁任务`
        })
        continue
      }
      const result = await this.store.getLatestBattleResult(battle.id)
      if (!result || result.status !== 'locked') {
        blockers.push({
          code: 'BATTLE_NOT_LOCKED',
          message: `第 ${battle.index + 1} 场结果尚未锁定`
        })
        continue
      }
      const battleRule = publication.ruleConfig as JudgingRule
      if (battleRule.mode !== 'audition') {
        blockers.push({ code: 'UNSUPPORTED_RULE', message: '排名范围包含非海选计分场次' })
        continue
      }
      if (!rule) {
        rule = battleRule
        ruleHash = publication.ruleHash
      } else if (publication.ruleHash !== ruleHash) {
        blockers.push({ code: 'MIXED_RULES', message: '范围内场次使用了不同的评分规则' })
        continue
      }
      const snapshot = publication.battleSnapshot as BattleSnapshot
      const snapshotBreakers = new Map(snapshot.breakers.map((item) => [item.breakerId, item]))
      const stored = result.resultJson as unknown as StoredResult
      const aggregate = stored.aggregate
      if (!aggregate || !Array.isArray(aggregate.rows)) {
        blockers.push({ code: 'RESULT_INVALID', message: `第 ${battle.index + 1} 场结果缺少成绩明细` })
        continue
      }
      for (const row of aggregate.rows) {
        const breaker = snapshotBreakers.get(row.breakerId)
        if (!breaker) {
          blockers.push({ code: 'BREAKER_MISSING', message: `第 ${battle.index + 1} 场结果包含未知选手` })
          continue
        }
        totals.push({ breakerId: breaker.groupMemberId, exact: row.exact })
        people.set(breaker.groupMemberId, {
          participantId: breaker.participantId,
          name: breaker.name,
          bibNo: breaker.bibNo
        })
      }
      sourceResultVersions.push({
        battleId: battle.id,
        battleIndex: battle.index,
        publicationId: publication.id,
        resultId: result.id,
        resultVersion: result.version,
        ruleHash: publication.ruleHash
      })
      battleCount += 1
    }

    let rows: Record<string, unknown>[] = []
    let rankingBlockers = blockers
    if (rule) {
      const ranking = computeRanking(rule, totals, decisions)
      rows = ranking.rows.map((row) => ({
        groupMemberId: row.breakerId,
        participantId: people.get(row.breakerId)?.participantId || null,
        name: people.get(row.breakerId)?.name || row.breakerId,
        bibNo: people.get(row.breakerId)?.bibNo || '',
        score: row.score,
        exact: row.exact,
        rank: row.rank
      }))
      rankingBlockers = blockers.concat(
        ranking.blockers.map((item) => ({
          code: item.code,
          message: item.message,
          breakerIds: item.breakerIds
        }))
      )
    }
    const hash = sha256({ rows, sourceResultVersions, decisions })
    return {
      meta,
      rows,
      blockers: rankingBlockers,
      sourceResultVersions,
      hash,
      rule,
      battleCount
    }
  }

  async getPreview(actor: RankingActor, groupId: string, decisions: TieDecision[] = []) {
    const meta = await this.loadMeta(groupId)
    await this.requireIndependentReviewer(actor, meta)
    const preview = await this.buildRanking(groupId, decisions)
    const latest = await this.store.getLatestRankingSnapshot(`${meta.phaseId}:${meta.groupId}`)
    return {
      ...preview,
      latestSnapshot: latest
        ? {
            id: latest.id,
            version: latest.version,
            status: latest.status,
            rows: latest.rowsJson,
            lockedAt: latest.lockedAt
          }
        : null
    }
  }

  @Transactional()
  async confirm(actor: RankingActor, groupId: string, decisions: TieDecision[] = []) {
    const meta = await this.loadMeta(groupId)
    await this.requireIndependentReviewer(actor, meta)
    await this.store.lockGroup(groupId)
    const preview = await this.buildRanking(groupId, decisions)
    if (preview.blockers.length > 0) {
      throw new BadRequestException(preview.blockers.map((item) => item.message))
    }
    const scopeKey = `${meta.phaseId}:${meta.groupId}`
    const latest = await this.store.getLatestRankingSnapshot(scopeKey)
    if (latest && latest.status !== 'superseded') throw new ConflictException('该排名已确认或已锁定')
    const version = (latest?.version || 0) + 1
    const id = ID.generate().value
    const now = new Date()
    await this.store.tx
      .insertInto('officiating_ranking_snapshots')
      .values({
        id,
        tenantId: meta.tenantId,
        matchId: meta.matchId,
        phaseId: meta.phaseId,
        groupId: meta.groupId,
        scopeKey,
        version,
        status: 'confirmed',
        rowsJson: preview.rows as any,
        blockersJson: [] as any,
        sourceResultVersions: preview.sourceResultVersions as any,
        hash: preview.hash,
        createdBy: actor.userId,
        createdAt: now,
        confirmedBy: actor.userId,
        confirmedAt: now
      })
      .execute()
    await this.audit(meta, id, 'ranking_confirmed', actor.userId, { version, decisions, hash: preview.hash })
    return { id, version, status: 'confirmed', rows: preview.rows }
  }

  @Transactional()
  async lock(actor: RankingActor, groupId: string) {
    const meta = await this.loadMeta(groupId)
    await this.requireIndependentReviewer(actor, meta)
    await this.store.lockGroup(groupId)
    const scopeKey = `${meta.phaseId}:${meta.groupId}`
    const latest = await this.store.getLatestRankingSnapshot(scopeKey)
    if (!latest) throw new ConflictException('排名尚未确认')
    if (latest.status === 'locked') throw new ConflictException('排名已经锁定')
    if (latest.status !== 'confirmed') throw new ConflictException('排名快照已失效')
    const now = new Date()
    await this.store.tx
      .updateTable('officiating_ranking_snapshots')
      .set({ status: 'locked', lockedBy: actor.userId, lockedAt: now })
      .where('id', '=', latest.id)
      .execute()
    for (const row of latest.rowsJson as unknown as { groupMemberId: string; rank: number; score: number }[]) {
      if (!row.groupMemberId) continue
      await this.store.tx
        .updateTable('group_members')
        .set({ standing: row.rank, score: Math.round(row.score) })
        .where('id', '=', row.groupMemberId)
        .execute()
    }
    await this.audit(meta, latest.id, 'ranking_locked', actor.userId, { version: latest.version })
    return { id: latest.id, version: latest.version, status: 'locked', lockedAt: now }
  }

  async getLockedForMatch(actor: RankingActor, matchId: string) {
    const assignments = await this.store.getStaffMatches(actor.userId)
    const assignment = assignments.find((item) => item.matchId === matchId)
    if (!assignment) throw new ForbiddenException('无权查看该赛事排名')
    if (actor.tenantId && actor.tenantId !== assignment.tenantId) throw new ForbiddenException('无权查看该赛事排名')
    const snapshots = await this.store.getRankingSnapshotsForMatch(matchId)
    const latestByScope = new Map<string, (typeof snapshots)[number]>()
    for (const snapshot of snapshots) {
      const existing = latestByScope.get(snapshot.scopeKey)
      if (!existing || snapshot.version > existing.version) latestByScope.set(snapshot.scopeKey, snapshot)
    }
    const items = []
    for (const item of [...latestByScope.values()]) {
      if (item.tenantId !== assignment.tenantId) continue
      const meta = await this.store.getGroupPhaseMeta(item.groupId)
      items.push({
        id: item.id,
        matchId: item.matchId,
        phaseId: item.phaseId,
        phaseName: meta?.phaseName || '',
        eventName: meta?.eventName || '',
        groupId: item.groupId,
        groupIndex: meta?.groupIndex ?? null,
        version: item.version,
        rows: item.rowsJson,
        sourceResultVersions: item.sourceResultVersions,
        lockedAt: item.lockedAt
      })
    }
    return items
  }

  private async audit(
    meta: NonNullable<Awaited<ReturnType<OfficiatingStore['getGroupPhaseMeta']>>>,
    entityId: string,
    action: string,
    actorUserId: string,
    payload: Record<string, unknown>
  ) {
    await this.store.tx
      .insertInto('officiating_audit_logs')
      .values({
        id: ID.generate().value,
        tenantId: meta.tenantId,
        publicationId: null,
        battleId: null,
        entityType: 'ranking_snapshot',
        entityId,
        action,
        actorUserId,
        reason: null,
        payloadJson: payload as any,
        createdAt: new Date()
      })
      .execute()
  }
}
