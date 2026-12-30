import {
  JudgingRule,
  resolveDefaultRule,
  validateJudgingRule
} from '../domain/judging-rule'
import { BattleSnapshot, SnapshotBreaker } from '../domain/publication'
import { ScoringContext } from '../domain/scoring-engine'
import { sha256 } from '../domain/canonical-hash'
import { OfficiatingStore } from '../infrastructure/officiating.store'
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'

export interface EligibleStaff {
  officialId: string
  name: string
  userId: string
  functionType: string
  loginCode: string | null
}

export interface BattlePreflight {
  battle: {
    battleId: string
    battleType: string
    battleIndex: number
    battleStatus: string
    phaseAlias: string
    phaseId: string
    phaseName: string
    phaseType: string
    groupId: string
    eventId: string
    eventName: string
    matchId: string
  }
  rounds: { id: string; index: number }[]
  snapshot: BattleSnapshot | null
  rule: JudgingRule | null
  ruleConfigId: string | null
  ruleSource: 'config' | 'default' | null
  ruleHash: string | null
  fingerprint: string | null
  blockers: string[]
  eligibleJudges: EligibleStaff[]
  eligibleReviewers: EligibleStaff[]
}

export interface RosterSelection {
  judges: (EligibleStaff & { refereeId?: string })[]
  reviewers: EligibleStaff[]
}

const ROSTER_FUNCTIONS = ['judge', 'headJudge', 'chair']

@Injectable()
export class OfficiatingPreflightService {
  constructor(private readonly store: OfficiatingStore) {}

  private activeStaff(
    staff: Awaited<ReturnType<OfficiatingStore['getMatchStaff']>>,
    tenantId: string
  ): (EligibleStaff & { officialId: string })[] {
    return staff
      .filter((item) => {
        return (
          ROSTER_FUNCTIONS.includes(item.functionType) &&
          !!item.userId &&
          !item.isBlocked &&
          (item.userRole as string) === (item.functionType as string) &&
          item.userTenantId === tenantId
        )
      })
      .map((item) => ({
        officialId: item.officialId,
        name: item.name,
        userId: item.userId as string,
        functionType: item.functionType,
        loginCode: item.loginCode ?? null
      }))
  }

  async preflight(
    tenantId: string,
    battleId: string,
    options: { ruleConfigId?: string | null; redBreakerId?: string | null } = {}
  ): Promise<BattlePreflight> {
    const bundle = await this.store.getBattleBundle(battleId, tenantId)
    if (!bundle) throw new NotFoundException('场次不存在或无权访问')
    const breakers = await this.store.getBreakersOfBattle(battleId)
    const rounds = await this.store.getRoundsOfBattle(battleId)
    const staff = await this.store.getMatchStaff(bundle.matchId, tenantId)
    const active = this.activeStaff(staff, tenantId)
    const eligibleJudges = active.filter((item) => item.functionType === 'judge')
    const eligibleReviewers = active.filter((item) => ['headJudge', 'chair'].includes(item.functionType))
    const blockers: string[] = []

    const structuralReady =
      breakers.length > 0 &&
      breakers.every((item) => {
        return item.breakerType === 'hasBeenDetermined' && !!item.groupMemberId && !!item.participantId && !!item.name
      })
    if (!structuralReady) blockers.push('场次选手尚未全部确定，不能发布执裁任务')
    if (bundle.battleType === 'versus' && breakers.length !== 2) {
      blockers.push('对战评分必须恰好有两名已确定选手')
    }
    if (bundle.battleType === 'solo' && breakers.length < 1) {
      blockers.push('海选评分至少需要一名已确定选手')
    }
    if (rounds.length === 0) blockers.push('场次尚未生成计分轮次')
    if (rounds.length > 1) blockers.push('当前仅支持单轮计分场次，多轮汇总规则尚未配置')

    let rule: JudgingRule | null = null
    let ruleConfigId: string | null = null
    let ruleSource: 'config' | 'default' | null = null
    if (options.ruleConfigId) {
      const row = await this.store.getRuleConfigById(options.ruleConfigId, tenantId)
      if (!row || row.eventId !== bundle.eventId) {
        blockers.push('指定的评分规则不存在或不属于该赛项')
      } else {
        rule = row.config as JudgingRule
        ruleConfigId = row.id
        ruleSource = 'config'
      }
    } else {
      const row = await this.store.getLatestRuleConfig(bundle.eventId, bundle.phaseId, tenantId)
      if (row) {
        rule = row.config as JudgingRule
        ruleConfigId = row.id
        ruleSource = 'config'
      } else {
        try {
          rule = resolveDefaultRule({
            phaseType: bundle.phaseType,
            grade: (bundle.phaseSchema as { grade?: { type?: string; dimensions?: { name: string; value: number }[] } })
              ?.grade
          })
          ruleSource = 'default'
        } catch (error) {
          blockers.push((error as Error).message)
        }
      }
    }
    if (rule) {
      const ruleBlockers = validateJudgingRule(rule)
      blockers.push(...ruleBlockers.map((item) => item.message))
      if (rule.mode === 'audition' && bundle.battleType !== 'solo') {
        blockers.push('海选绝对分规则只能用于单人场次')
      }
      if (rule.mode !== 'audition' && bundle.battleType !== 'versus') {
        blockers.push('对战/投票规则只能用于红蓝双方场次')
      }
    }

    let snapshot: BattleSnapshot | null = null
    if (structuralReady && rounds.length > 0) {
      try {
        snapshot = this.buildSnapshot(bundle, breakers, rounds[0], rule, options.redBreakerId || null)
      } catch (error) {
        blockers.push((error as Error).message)
      }
    }

    const ruleHash = rule && validateJudgingRule(rule).length === 0 ? sha256(rule) : null
    const fingerprint = snapshot ? sha256(snapshot) : null

    return {
      battle: {
        battleId: bundle.battleId,
        battleType: bundle.battleType,
        battleIndex: bundle.battleIndex,
        battleStatus: bundle.battleStatus,
        phaseAlias: bundle.phaseAlias,
        phaseId: bundle.phaseId,
        phaseName: bundle.phaseName,
        phaseType: bundle.phaseType,
        groupId: bundle.groupId,
        eventId: bundle.eventId,
        eventName: bundle.eventName,
        matchId: bundle.matchId
      },
      rounds: rounds.map((round) => ({ id: round.id, index: round.index })),
      snapshot,
      rule,
      ruleConfigId,
      ruleSource,
      ruleHash,
      fingerprint,
      blockers,
      eligibleJudges,
      eligibleReviewers
    }
  }

  private buildSnapshot(
    bundle: NonNullable<Awaited<ReturnType<OfficiatingStore['getBattleBundle']>>>,
    breakers: Awaited<ReturnType<OfficiatingStore['getBreakersOfBattle']>>,
    round: Awaited<ReturnType<OfficiatingStore['getRoundsOfBattle']>>[number],
    rule: JudgingRule | null,
    redBreakerOverride: string | null
  ): BattleSnapshot {
    let redBreakerId: string | null = null
    let blueBreakerId: string | null = null
    if (bundle.battleType === 'versus') {
      if (breakers.length !== 2) throw new Error('对战评分必须恰好有两名已确定选手')
      if (redBreakerOverride) {
        if (!breakers.some((item) => item.breakerId === redBreakerOverride)) {
          throw new Error('指定的红方选手不属于本场')
        }
        redBreakerId = redBreakerOverride
        blueBreakerId = breakers.find((item) => item.breakerId !== redBreakerOverride)?.breakerId as string
      } else {
        const red = breakers.find((item) => item.color === 'red')
        const blue = breakers.find((item) => item.color === 'blue')
        if (red && blue) {
          redBreakerId = red.breakerId
          blueBreakerId = blue.breakerId
        } else {
          redBreakerId = breakers[0].breakerId
          blueBreakerId = breakers[1].breakerId
        }
      }
      if (rule && rule.mode === 'audition') throw new Error('海选绝对分规则不能用于红蓝对战')
    } else if (rule && rule.mode !== 'audition') {
      throw new Error('对战/投票规则不能用于单人场次')
    }

    const mappedBreakers: SnapshotBreaker[] = breakers.map((item) => {
      const side =
        bundle.battleType === 'versus'
          ? item.breakerId === redBreakerId
            ? 'red'
            : 'blue'
          : 'solo'
      return {
        breakerId: item.breakerId,
        groupMemberId: item.groupMemberId as string,
        participantId: item.participantId as string,
        name: item.name as string,
        bibNo: item.bibNo as string,
        side,
        color: item.color || 'none'
      }
    })

    return {
      battleId: bundle.battleId,
      matchId: bundle.matchId,
      eventId: bundle.eventId,
      eventName: bundle.eventName,
      phaseId: bundle.phaseId,
      phaseName: bundle.phaseName,
      phaseType: bundle.phaseType,
      phaseAlias: bundle.phaseAlias,
      groupId: bundle.groupId,
      battleType: bundle.battleType as 'solo' | 'versus',
      battleIndex: bundle.battleIndex,
      roundId: round.id,
      roundIndex: round.index,
      breakers: mappedBreakers,
      redBreakerId,
      blueBreakerId
    }
  }

  async getEligibleStaff(tenantId: string, matchId: string) {
    const staff = await this.store.getMatchStaff(matchId, tenantId)
    const active = this.activeStaff(staff, tenantId)
    return {
      judges: active.filter((item) => item.functionType === 'judge'),
      reviewers: active.filter((item) => ['headJudge', 'chair'].includes(item.functionType))
    }
  }

  async validateRoster(
    tenantId: string,
    matchId: string,
    judgeOfficialIds: string[],
    options: { checkReviewers?: boolean } = {}
  ): Promise<RosterSelection> {
    if (!Array.isArray(judgeOfficialIds) || judgeOfficialIds.length === 0) {
      throw new BadRequestException('至少需要选择一名评分裁判')
    }
    if (new Set(judgeOfficialIds).size !== judgeOfficialIds.length) {
      throw new BadRequestException('评分裁判名单中存在重复官员')
    }
    const staff = await this.store.getMatchStaff(matchId, tenantId)
    const active = this.activeStaff(staff, tenantId)
    const eligibleJudges = active.filter((item) => item.functionType === 'judge')
    const eligibleReviewers = active.filter((item) => ['headJudge', 'chair'].includes(item.functionType))
    const judges = judgeOfficialIds.map((officialId) => {
      const found = eligibleJudges.find((item) => item.officialId === officialId)
      if (!found) throw new BadRequestException('裁判名单中包含无有效账号或非裁判角色的官员')
      return found
    })
    if (new Set(judges.map((item) => item.userId)).size !== judges.length) {
      throw new BadRequestException('同一账号不能在同一场次重复评分')
    }
    const reviewerUserIds = new Set(judges.map((item) => item.userId))
    const reviewers = eligibleReviewers.filter((item) => !reviewerUserIds.has(item.userId))
    if (options.checkReviewers !== false && reviewers.length === 0) {
      throw new BadRequestException('需要至少一名未参与本场评分的裁判长或主评审负责确认')
    }
    return { judges, reviewers }
  }

  contextFromSnapshot(snapshot: BattleSnapshot): ScoringContext {
    return {
      battleId: snapshot.battleId,
      type: snapshot.battleType,
      breakers: snapshot.breakers.map((item) => ({ breakerId: item.breakerId, name: item.name })),
      redBreakerId: snapshot.redBreakerId || undefined,
      blueBreakerId: snapshot.blueBreakerId || undefined
    }
  }

  async liveFingerprint(snapshot: BattleSnapshot, tenantId: string): Promise<string | null> {
    const bundle = await this.store.getBattleBundle(snapshot.battleId, tenantId)
    if (!bundle) return null
    const breakers = await this.store.getBreakersOfBattle(snapshot.battleId)
    const rounds = await this.store.getRoundsOfBattle(snapshot.battleId)
    const round = rounds.find((item) => item.id === snapshot.roundId)
    if (!bundle || !round || rounds.length !== 1 || breakers.length === 0) return null
    try {
      const live = this.buildSnapshot(bundle, breakers, round, null, snapshot.redBreakerId)
      return sha256(live)
    } catch (error) {
      void error
      return null
    }
  }
}
