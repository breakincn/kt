import ID from '../../shared/ddd/value-objects/identifier.vo'
import { BreakerTypeEnum } from '../../battle/domain/model/battle/breaker.entity'
import { OfficiatingStore } from '../infrastructure/officiating.store'
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { Transactional } from '@nestjs-cls/transactional'

export interface AdvancementActor {
  userId: string
  tenantId: string
}

interface RankingRowLike {
  groupMemberId?: string
  participantId?: string | null
  name?: string
  bibNo?: string
  rank?: number
  score?: number
}

const asRows = (value: unknown): RankingRowLike[] => {
  return Array.isArray(value) ? (value as RankingRowLike[]) : []
}

const battleTypeLabel = (type: string): string => {
  return type === 'versus' ? '红蓝对战' : '单人海选'
}

const slotColorLabel = (color: string | null | undefined): string => {
  if (color === 'red') return '红方槽位'
  if (color === 'blue') return '蓝方槽位'
  return '选手槽位'
}

@Injectable()
export class OfficiatingAdvancementService {
  constructor(private readonly store: OfficiatingStore) {}

  private requireTenant(actor: AdvancementActor): string {
    if (!actor.tenantId) throw new BadRequestException('当前账号未关联租户')
    return actor.tenantId
  }

  private async loadMatch(actor: AdvancementActor, matchId: string) {
    const tenantId = this.requireTenant(actor)
    if (!matchId) throw new BadRequestException('缺少赛事')
    const match = await this.store.getMatchForTenant(matchId, tenantId)
    if (!match) throw new NotFoundException('赛事不存在或无权访问')
    return match
  }

  private slotView(slot: NonNullable<Awaited<ReturnType<OfficiatingStore['getBreakerSlot']>>>) {
    const color = slotColorLabel(slot.color)
    const shortId = String(slot.breakerId || '').slice(-4)
    return {
      breakerId: slot.breakerId,
      breakerType: slot.breakerType,
      groupMemberId: slot.groupMemberId,
      battleId: slot.battleId,
      battleIndex: slot.battleIndex,
      battleType: slot.battleType,
      battleStatus: slot.battleStatus,
      battleStartFrom: slot.battleStartFrom,
      battleLabel:
        (slot.eventName || '赛项') +
        ' · ' +
        (slot.phaseName || '阶段') +
        ' · 第 ' +
        (Number(slot.battleIndex) + 1) +
        ' 场',
      phaseAliasLabel: slot.phaseAlias || '',
      slotLabel: color + (shortId ? ' ' + shortId : ''),
      hasPublication: false
    }
  }

  async getSetup(actor: AdvancementActor, matchId: string) {
    const match = await this.loadMatch(actor, matchId)
    const tenantId = this.requireTenant(actor)
    const groups = await this.store.getGroupsForMatch(match.id, tenantId)
    const sourceGroups = []
    for (const group of groups) {
      const latest = await this.store.getLatestRankingSnapshot(`${group.phaseId}:${group.groupId}`)
      if (!latest || latest.status !== 'locked') continue
      sourceGroups.push({
        groupId: group.groupId,
        groupIndex: group.groupIndex,
        phaseId: group.phaseId,
        phaseName: group.phaseName,
        phaseType: group.phaseType,
        eventId: group.eventId,
        eventName: group.eventName,
        snapshotId: latest.id,
        version: latest.version,
        lockedAt: latest.lockedAt,
        rows: asRows(latest.rowsJson).map((row) => ({
          groupMemberId: row.groupMemberId || '',
          participantId: row.participantId || null,
          name: row.name || '',
          bibNo: row.bibNo || '',
          rank: Number(row.rank),
          score: row.score === undefined ? null : row.score
        }))
      })
    }

    const breakers = await this.store.getBattleBreakersForMatch(match.id, tenantId)
    const publications = await this.store.getPublicationsOfMatch(match.id, tenantId)
    const activePublicationByBattle = new Map<string, string>()
    for (const publication of publications) {
      if (publication.status !== 'cancelled') activePublicationByBattle.set(publication.battleId, publication.id)
    }
    const battleOpen = (slot: { battleId: string; battleStatus: string; battleStartFrom: Date | null }) => {
      return (
        ['new', 'ready'].includes(slot.battleStatus) &&
        !slot.battleStartFrom &&
        !activePublicationByBattle.has(slot.battleId)
      )
    }

    const slotMap = new Map(breakers.map((item) => [item.breakerId, item]))
    const sourceGroupMap = new Map(sourceGroups.map((item) => [item.groupId, item]))
    const mappingsRaw = await this.store.getAdvancementMappingsByMatch(match.id)
    const applicationsRaw = await this.store.getAdvancementApplicationsByMatch(match.id)
    const applicationByMapping = new Map(applicationsRaw.map((item) => [item.mappingId, item]))
    const mappedTargets = new Set(mappingsRaw.map((item) => item.targetBreakerId))

    const targetSlots = breakers
      .filter((item) => item.breakerType === 'toBeDetermined' && !item.groupMemberId && !mappedTargets.has(item.breakerId))
      .map((item) => {
        const view = this.slotView(item)
        const pubId = activePublicationByBattle.get(item.battleId) || ''
        const open = battleOpen(item)
        return Object.assign({}, view, {
          hasPublication: !!pubId,
          canMap: open,
          blockedReason: !open ? '目标场次已开始或已有发布记录' : ''
        })
      })

    const mappings = mappingsRaw.map((mapping) => {
      const slot = slotMap.get(mapping.targetBreakerId)
      const group = sourceGroupMap.get(mapping.sourceGroupId)
      const rows = group ? group.rows : []
      const matchedRows = rows.filter((row) => Number(row.rank) === mapping.sourceRank)
      const row = matchedRows.length === 1 ? matchedRows[0] : null
      const app = applicationByMapping.get(mapping.id) || null
      const slotOpen = slot ? battleOpen(slot) : false
      let blockedReason = ''
      if (app) blockedReason = '已应用晋级'
      else if (!group) blockedReason = '来源小组暂无已锁定排名'
      else if (matchedRows.length !== 1) blockedReason = '来源名次不可用或存在并列'
      else if (!slot) blockedReason = '目标槽位不存在'
      else if (slot.breakerType !== 'toBeDetermined' || !!slot.groupMemberId) blockedReason = '目标槽位已确定'
      else if (!slotOpen) blockedReason = '目标场次已开始或已有发布记录'
      return {
        id: mapping.id,
        sourceGroupId: mapping.sourceGroupId,
        sourceRank: mapping.sourceRank,
        sourceGroupLabel: group
          ? group.eventName + ' · ' + group.phaseName + ' · 小组 ' + (group.groupIndex + 1)
          : '来源小组',
        sourceRowName: row ? (row.bibNo ? '#' + row.bibNo + ' ' : '') + row.name : '',
        sourceScore: row ? row.score : null,
        targetBattleId: mapping.targetBattleId,
        targetBreakerId: mapping.targetBreakerId,
        targetBattleLabel: slot
          ? (slot.eventName || '赛项') +
            ' · ' +
            (slot.phaseName || '阶段') +
            ' · 第 ' +
            (Number(slot.battleIndex) + 1) +
            ' 场 · ' +
            battleTypeLabel(slot.battleType)
          : '目标场次',
        targetSlotLabel: slot ? slotColorLabel(slot.color) : '槽位',
        applied: !!app,
        appliedAt: app ? app.appliedAt : null,
        canApply: !app && !!row && !!slot && slot.breakerType === 'toBeDetermined' && !slot.groupMemberId && slotOpen,
        canDelete: !app,
        blockedReason
      }
    })

    return {
      match,
      sourceGroups,
      targetSlots,
      mappings,
      generatedAt: new Date()
    }
  }

  @Transactional()
  async saveMapping(
    actor: AdvancementActor,
    input: { sourceGroupId: string; sourceRank: number; targetBreakerId: string }
  ) {
    const tenantId = this.requireTenant(actor)
    if (!input || !input.sourceGroupId || !input.targetBreakerId) throw new BadRequestException('缺少来源或目标槽位')
    const sourceRank = Number(input.sourceRank)
    if (!Number.isInteger(sourceRank) || sourceRank < 1) throw new BadRequestException('来源名次必须为正整数')
    const slot = await this.store.getBreakerSlot(input.targetBreakerId)
    if (!slot || slot.tenantId !== tenantId) throw new NotFoundException('目标槽位不存在或无权访问')
    if (slot.breakerType !== 'toBeDetermined' || slot.groupMemberId) {
      throw new ConflictException('目标槽位已经确定，不能再设置来源')
    }
    if (!['new', 'ready'].includes(slot.battleStatus) || slot.battleStartFrom) {
      throw new ConflictException('目标场次已经开始，不能设置晋级映射')
    }
    const existingPublication = await this.store.getPublicationByBattle(slot.battleId)
    if (existingPublication && existingPublication.status !== 'cancelled') {
      throw new ConflictException('目标场次已有发布记录，不能设置晋级映射')
    }
    const meta = await this.store.getGroupPhaseMeta(input.sourceGroupId)
    if (!meta || meta.tenantId !== tenantId || meta.matchId !== slot.matchId) {
      throw new BadRequestException('来源小组不属于该赛事')
    }
    const snapshot = await this.store.getLatestRankingSnapshot(`${meta.phaseId}:${meta.groupId}`)
    if (!snapshot || snapshot.status !== 'locked') {
      throw new BadRequestException('来源小组排名尚未锁定，不能建立晋级映射')
    }
    const matched = asRows(snapshot.rowsJson).filter((row) => Number(row.rank) === sourceRank)
    if (matched.length === 0) throw new BadRequestException('来源名次不在已锁定排名中')
    if (matched.length > 1) throw new BadRequestException('来源名次存在并列，无法映射到单一槽位')

    await this.store.lockBattleRow(slot.battleId)
    const lockedBreaker = await this.store.tx
      .selectFrom('breakers')
      .selectAll()
      .where('id', '=', input.targetBreakerId)
      .forUpdate()
      .executeTakeFirst()
    if (!lockedBreaker || lockedBreaker.type !== BreakerTypeEnum.TBD || lockedBreaker.groupMemberId) {
      throw new ConflictException('目标槽位已经确定，不能再设置来源')
    }
    const lockedPublication = await this.store.lockPublicationByBattle(slot.battleId)
    if (lockedPublication && lockedPublication.status !== 'cancelled') {
      throw new ConflictException('目标场次已有发布记录，不能设置晋级映射')
    }
    const now = new Date()
    const existingSource = await this.store.tx
      .selectFrom('officiating_advancement_mappings')
      .selectAll()
      .where('sourceGroupId', '=', input.sourceGroupId)
      .where('sourceRank', '=', sourceRank)
      .executeTakeFirst()
    if (existingSource && existingSource.targetBreakerId !== input.targetBreakerId) {
      throw new ConflictException('该名次已映射到其他槽位，请先删除原映射')
    }
    const existingTarget = await this.store.tx
      .selectFrom('officiating_advancement_mappings')
      .selectAll()
      .where('targetBreakerId', '=', input.targetBreakerId)
      .executeTakeFirst()
    if (existingSource && existingSource.targetBreakerId === input.targetBreakerId) {
      return { id: existingSource.id, updated: false }
    }
    let mappingId: string
    if (existingTarget) {
      const existingApp = await this.store.getAdvancementApplicationByMapping(existingTarget.id)
      if (existingApp) throw new ConflictException('该槽位已应用晋级，不能修改映射')
      mappingId = existingTarget.id
      await this.store.tx
        .updateTable('officiating_advancement_mappings')
        .set({ sourceGroupId: input.sourceGroupId, sourceRank, updatedAt: now })
        .where('id', '=', mappingId)
        .execute()
    } else {
      mappingId = ID.generate().value
      await this.store.tx
        .insertInto('officiating_advancement_mappings')
        .values({
          id: mappingId,
          tenantId,
          matchId: slot.matchId,
          sourceGroupId: input.sourceGroupId,
          sourceRank,
          targetBattleId: slot.battleId,
          targetBreakerId: input.targetBreakerId,
          createdBy: actor.userId,
          createdAt: now,
          updatedAt: now
        })
        .execute()
    }
    await this.store.tx
      .insertInto('officiating_audit_logs')
      .values({
        id: ID.generate().value,
        tenantId,
        publicationId: null,
        battleId: slot.battleId,
        entityType: 'advancement_mapping',
        entityId: mappingId,
        action: existingTarget ? 'advancement_mapping_updated' : 'advancement_mapping_created',
        actorUserId: actor.userId,
        reason: null,
        payloadJson: {
          sourceGroupId: input.sourceGroupId,
          sourceRank,
          targetBreakerId: input.targetBreakerId
        } as any,
        createdAt: now
      })
      .execute()
    return { id: mappingId, updated: !!existingTarget }
  }

  @Transactional()
  async deleteMapping(actor: AdvancementActor, mappingId: string) {
    const tenantId = this.requireTenant(actor)
    const existing = await this.store.getAdvancementMappingById(mappingId)
    if (!existing || existing.tenantId !== tenantId) throw new NotFoundException('晋级映射不存在')
    const mapping = await this.store.lockAdvancementMapping(mappingId)
    if (!mapping) throw new NotFoundException('晋级映射不存在')
    const app = await this.store.getAdvancementApplicationByMapping(mapping.id)
    if (app) throw new ConflictException('晋级已应用，不能删除映射')
    await this.store.tx.deleteFrom('officiating_advancement_mappings').where('id', '=', mapping.id).execute()
    await this.store.tx
      .insertInto('officiating_audit_logs')
      .values({
        id: ID.generate().value,
        tenantId,
        publicationId: null,
        battleId: mapping.targetBattleId,
        entityType: 'advancement_mapping',
        entityId: mapping.id,
        action: 'advancement_mapping_deleted',
        actorUserId: actor.userId,
        reason: null,
        payloadJson: {
          sourceGroupId: mapping.sourceGroupId,
          sourceRank: mapping.sourceRank,
          targetBreakerId: mapping.targetBreakerId
        } as any,
        createdAt: new Date()
      })
      .execute()
    return { id: mapping.id, deleted: true }
  }

  @Transactional()
  async applyMapping(actor: AdvancementActor, mappingId: string) {
    const tenantId = this.requireTenant(actor)
    const existing = await this.store.getAdvancementMappingById(mappingId)
    if (!existing || existing.tenantId !== tenantId) throw new NotFoundException('晋级映射不存在')
    const slot = await this.store.getBreakerSlot(existing.targetBreakerId)
    if (!slot || slot.tenantId !== tenantId) throw new NotFoundException('目标槽位不存在')
    await this.store.lockBattleRow(slot.battleId)
    const mapping = await this.store.lockAdvancementMapping(mappingId)
    if (!mapping) throw new NotFoundException('晋级映射不存在')
    const existingApp = await this.store.getAdvancementApplicationByMapping(mapping.id)
    if (existingApp) throw new ConflictException('该晋级映射已经应用')
    const lockedBreaker = await this.store.tx
      .selectFrom('breakers')
      .selectAll()
      .where('id', '=', mapping.targetBreakerId)
      .forUpdate()
      .executeTakeFirst()
    if (!lockedBreaker) throw new NotFoundException('目标槽位不存在')
    if (lockedBreaker.type !== 'toBeDetermined' || lockedBreaker.groupMemberId) {
      throw new ConflictException('目标槽位已确定，不能应用晋级')
    }
    if (!['new', 'ready'].includes(slot.battleStatus) || slot.battleStartFrom) {
      throw new ConflictException('目标场次已经开始，不能应用晋级')
    }
    const publication = await this.store.lockPublicationByBattle(slot.battleId)
    if (publication && publication.status !== 'cancelled') {
      throw new ConflictException('目标场次已有发布记录，不能应用晋级')
    }
    const meta = await this.store.getGroupPhaseMeta(mapping.sourceGroupId)
    if (!meta || meta.tenantId !== tenantId || meta.matchId !== slot.matchId) {
      throw new ConflictException('晋级映射来源与目标赛事不匹配')
    }
    const snapshot = await this.store.getLatestRankingSnapshot(`${meta.phaseId}:${meta.groupId}`)
    if (!snapshot || snapshot.status !== 'locked') {
      throw new ConflictException('来源小组排名已变化或未锁定，请刷新后重试')
    }
    const matched = asRows(snapshot.rowsJson).filter((row) => Number(row.rank) === mapping.sourceRank)
    if (matched.length !== 1) throw new ConflictException('来源名次不存在或存在并列，无法应用晋级')
    const row = matched[0]
    if (!row.groupMemberId) throw new ConflictException('来源排名缺少选手小组记录')

    const now = new Date()
    await this.store.tx
      .updateTable('breakers')
      .set({ type: BreakerTypeEnum.HBD, groupMemberId: row.groupMemberId })
      .where('id', '=', mapping.targetBreakerId)
      .execute()
    const applicationId = ID.generate().value
    await this.store.tx
      .insertInto('officiating_advancement_applications')
      .values({
        id: applicationId,
        tenantId,
        matchId: slot.matchId,
        mappingId: mapping.id,
        sourceGroupId: mapping.sourceGroupId,
        sourceRank: mapping.sourceRank,
        snapshotId: snapshot.id,
        sourceGroupMemberId: row.groupMemberId,
        sourceParticipantId: row.participantId || null,
        sourceName: row.name || '',
        targetBattleId: slot.battleId,
        targetBreakerId: mapping.targetBreakerId,
        appliedByUserId: actor.userId,
        appliedAt: now,
        createdAt: now
      })
      .execute()
    await this.store.tx
      .insertInto('officiating_audit_logs')
      .values({
        id: ID.generate().value,
        tenantId,
        publicationId: null,
        battleId: slot.battleId,
        entityType: 'advancement_application',
        entityId: applicationId,
        action: 'advancement_applied',
        actorUserId: actor.userId,
        reason: null,
        payloadJson: {
          mappingId: mapping.id,
          sourceGroupId: mapping.sourceGroupId,
          sourceRank: mapping.sourceRank,
          snapshotId: snapshot.id,
          sourceGroupMemberId: row.groupMemberId,
          sourceName: row.name || '',
          targetBreakerId: mapping.targetBreakerId
        } as any,
        createdAt: now
      })
      .execute()
    return {
      id: applicationId,
      mappingId: mapping.id,
      status: 'applied',
      appliedAt: now,
      targetBattleId: slot.battleId,
      targetBreakerId: mapping.targetBreakerId,
      sourceName: row.name || ''
    }
  }
}
