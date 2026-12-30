import {
  DEDUCTION_LEVELS,
  DeductionLevel,
  JudgingRule,
  deductionTick
} from './judging-rule'
import {
  ExactNumber,
  Rational,
  addRational,
  compareRational,
  divideRational,
  fromExactNumber,
  rational,
  roundRational,
  subtractRational,
  toExactNumber
} from './exact-number'

export interface ScoreBreaker {
  breakerId: string
  name?: string
}

export interface ScoringContext {
  battleId: string
  type: 'solo' | 'versus'
  breakers: ScoreBreaker[]
  redBreakerId?: string
  blueBreakerId?: string
}

export interface AuditionAthleteInput {
  breakerId: string
  values: Record<string, number>
}

export interface AuditionCardInput {
  mode: 'audition'
  athletes: AuditionAthleteInput[]
}

export interface VersusCardInput {
  mode: 'versus'
  dimensions: Record<string, number>
  redDeduction?: DeductionLevel
  blueDeduction?: DeductionLevel
}

export interface VoteCardInput {
  mode: 'vote'
  breakerId: string
}

export type ScoreCardInput = AuditionCardInput | VersusCardInput | VoteCardInput

export interface AuditionCardComputation {
  mode: 'audition'
  rows: { breakerId: string; score: number; exact: ExactNumber }[]
}

export interface VersusCardComputation {
  mode: 'versus'
  redBreakerId: string
  blueBreakerId: string
  redScore: number
  blueScore: number
  margin: number
  redExact: ExactNumber
  blueExact: ExactNumber
  marginExact: ExactNumber
  redDeductionLevel: DeductionLevel
  blueDeductionLevel: DeductionLevel
  outcome: 'red' | 'blue' | 'tie'
}

export interface VoteCardComputation {
  mode: 'vote'
  breakerId: string
}

export type CardComputation = AuditionCardComputation | VersusCardComputation | VoteCardComputation

export interface AggregatedResult {
  mode: JudgingRule['mode']
  rows: { breakerId: string; score: number; exact: ExactNumber }[]
  versus?: {
    redBreakerId: string
    blueBreakerId: string
    redExact: ExactNumber
    blueExact: ExactNumber
    marginExact: ExactNumber
    outcome: 'red' | 'blue' | 'tie'
  }
  vote?: {
    counts: { breakerId: string; votes: number }[]
  }
  outcome: {
    winnerBreakerIds: string[]
    tie: boolean
  }
}

export interface RankingRow {
  breakerId: string
  score: number
  exact: ExactNumber
  rank: number
}

export interface RankingBlocker {
  code: 'TIE_UNRESOLVED' | 'TIE_DECISION_INVALID'
  breakerIds: string[]
  message: string
}

export interface RankingResult {
  rows: RankingRow[]
  blockers: RankingBlocker[]
}

export interface TieDecision {
  orderedBreakerIds: string[]
}

const requireIntegerTick = (value: unknown, label: string): number => {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new Error(`${label}必须是整数刻度`)
  }
  return value
}

const assertTickInDimension = (value: unknown, rule: JudgingRule, dimensionKey: string, label: string): number => {
  const dimension = rule.dimensions.find((item) => item.key === dimensionKey)
  if (!dimension) throw new Error(`维度不存在：${dimensionKey}`)
  const tick = requireIntegerTick(value, label)
  if (tick < dimension.minTick || tick > dimension.maxTick) {
    throw new Error(`${label}超出允许范围`)
  }
  if ((tick - dimension.minTick) % dimension.stepTick !== 0) {
    throw new Error(`${label}必须按 ${dimension.stepTick} 刻度递增`)
  }
  return tick
}

const assertDeductionLevel = (value: unknown, label: string): DeductionLevel => {
  if (value === undefined || value === null) return 'none'
  if (typeof value !== 'string' || !DEDUCTION_LEVELS.includes(value as DeductionLevel)) {
    throw new Error(`${label}的扣分等级无效`)
  }
  return value as DeductionLevel
}

const assertDimensionKeys = (values: unknown, rule: JudgingRule, label: string): Record<string, number> => {
  if (!values || typeof values !== 'object' || Array.isArray(values)) {
    throw new Error(`${label}缺少评分维度`)
  }
  const record = values as Record<string, number>
  const expectedKeys = rule.dimensions.map((item) => item.key)
  const actualKeys = Object.keys(record)
  const missing = expectedKeys.filter((key) => !actualKeys.includes(key))
  const extra = actualKeys.filter((key) => !expectedKeys.includes(key))
  if (missing.length > 0) throw new Error(`${label}缺少维度：${missing.join('、')}`)
  if (extra.length > 0) throw new Error(`${label}包含未知维度：${extra.join('、')}`)
  return record
}

const parseAuditionInput = (rule: JudgingRule, context: ScoringContext, raw: any): AuditionCardInput => {
  if (!Array.isArray(raw.athletes)) throw new Error('海选评分卡缺少选手评分')
  const breakerIds = context.breakers.map((item) => item.breakerId)
  const seen = new Set<string>()
  const athletes = raw.athletes.map((item: any, index: number) => {
    const breakerId = item && item.breakerId
    if (typeof breakerId !== 'string' || !breakerIds.includes(breakerId)) {
      throw new Error(`第 ${index + 1} 位选手不属于本场`)
    }
    if (seen.has(breakerId)) throw new Error('同一选手不能重复评分')
    seen.add(breakerId)
    const values = assertDimensionKeys(item.values, rule, '选手评分')
    const normalized: Record<string, number> = {}
    for (const dimension of rule.dimensions) {
      normalized[dimension.key] = assertTickInDimension(
        values[dimension.key],
        rule,
        dimension.key,
        `${dimension.name}评分`
      )
    }
    return { breakerId, values: normalized }
  })
  if (seen.size !== breakerIds.length) throw new Error('必须为本场每位选手完成评分')
  return { mode: 'audition', athletes }
}

const parseVersusInput = (rule: JudgingRule, raw: any): VersusCardInput => {
  const values = assertDimensionKeys(raw.dimensions, rule, '对战评分')
  const normalized: Record<string, number> = {}
  for (const dimension of rule.dimensions) {
    normalized[dimension.key] = assertTickInDimension(values[dimension.key], rule, dimension.key, dimension.name)
  }
  return {
    mode: 'versus',
    dimensions: normalized,
    redDeduction: assertDeductionLevel(raw.redDeduction, '红方扣分'),
    blueDeduction: assertDeductionLevel(raw.blueDeduction, '蓝方扣分')
  }
}

const parseVoteInput = (context: ScoringContext, raw: any): VoteCardInput => {
  if (typeof raw.breakerId !== 'string' || !context.breakers.some((item) => item.breakerId === raw.breakerId)) {
    throw new Error('投票必须选择本场选手')
  }
  return { mode: 'vote', breakerId: raw.breakerId }
}

const assertModeMatchesContext = (rule: JudgingRule, context: ScoringContext) => {
  if (rule.mode === 'audition' && context.type !== 'solo') throw new Error('海选规则只能用于单人场次')
  if (rule.mode !== 'audition' && context.type !== 'versus') throw new Error('对战规则只能用于红蓝双方场次')
  if (rule.mode === 'versus') {
    const ids = context.breakers.map((item) => item.breakerId)
    if (
      !context.redBreakerId ||
      !context.blueBreakerId ||
      context.redBreakerId === context.blueBreakerId ||
      !ids.includes(context.redBreakerId) ||
      !ids.includes(context.blueBreakerId)
    ) {
      throw new Error('本场红蓝双方尚未确定')
    }
  }
}

const totalWeight = (rule: JudgingRule): number => {
  return rule.dimensions.reduce((sum, dimension) => sum + dimension.weight, 0)
}

const computeAuditionCard = (rule: JudgingRule, input: AuditionCardInput): AuditionCardComputation => {
  const weight = totalWeight(rule)
  const denominator = rule.scale * weight
  return {
    mode: 'audition',
    rows: input.athletes.map((athlete) => {
      const numerator = rule.dimensions.reduce((sum, dimension) => {
        return sum + athlete.values[dimension.key] * dimension.weight
      }, 0)
      const exact = rational(numerator, denominator)
      return { breakerId: athlete.breakerId, score: roundRational(exact, rule.decimals), exact: toExactNumber(exact) }
    })
  }
}

const computeVersusExact = (rule: JudgingRule, context: ScoringContext, input: VersusCardInput) => {
  const weight = totalWeight(rule)
  const dimensionCount = rule.dimensions.length
  const denominator = rule.scale * weight
  let redNumerator = 0
  let blueNumerator = 0
  for (const dimension of rule.dimensions) {
    const tick = input.dimensions[dimension.key]
    if (tick < 0) redNumerator += -tick * dimension.weight * dimensionCount
    if (tick > 0) blueNumerator += tick * dimension.weight * dimensionCount
  }
  const redDeductionTick = deductionTick(rule, input.redDeduction)
  const blueDeductionTick = deductionTick(rule, input.blueDeduction)
  const red = rational(redNumerator - redDeductionTick * weight, denominator)
  const blue = rational(blueNumerator - blueDeductionTick * weight, denominator)
  const margin = subtractRational(blue, red)
  return {
    redBreakerId: context.redBreakerId as string,
    blueBreakerId: context.blueBreakerId as string,
    red,
    blue,
    margin,
    redDeductionTick,
    blueDeductionTick
  }
}

const computeVersusCard = (
  rule: JudgingRule,
  context: ScoringContext,
  input: VersusCardInput
): VersusCardComputation => {
  const exact = computeVersusExact(rule, context, input)
  const outcome =
    compareRational(exact.margin, rational(0)) > 0
      ? 'blue'
      : compareRational(exact.margin, rational(0)) < 0
        ? 'red'
        : 'tie'
  return {
    mode: 'versus',
    redBreakerId: exact.redBreakerId,
    blueBreakerId: exact.blueBreakerId,
    redScore: roundRational(exact.red, rule.decimals),
    blueScore: roundRational(exact.blue, rule.decimals),
    margin: roundRational(exact.margin, rule.decimals),
    redExact: toExactNumber(exact.red),
    blueExact: toExactNumber(exact.blue),
    marginExact: toExactNumber(exact.margin),
    redDeductionLevel: input.redDeduction || 'none',
    blueDeductionLevel: input.blueDeduction || 'none',
    outcome
  }
}

export function evaluateCard(
  rule: JudgingRule,
  context: ScoringContext,
  raw: unknown
): { input: ScoreCardInput; computed: CardComputation } {
  assertModeMatchesContext(rule, context)
  if (!raw || typeof raw !== 'object' || (raw as any).mode !== rule.mode) {
    throw new Error('评分卡类型与当前规则不一致')
  }
  if (rule.mode === 'audition') {
    const input = parseAuditionInput(rule, context, raw)
    return { input, computed: computeAuditionCard(rule, input) }
  }
  if (rule.mode === 'versus') {
    const input = parseVersusInput(rule, raw)
    return { input, computed: computeVersusCard(rule, context, input) }
  }
  const input = parseVoteInput(context, raw)
  return { input, computed: { mode: 'vote', breakerId: input.breakerId } }
}

const meanRationals = (values: Rational[]): Rational => {
  return divideRational(
    values.reduce((sum, value) => addRational(sum, value), rational(0)),
    values.length
  )
}

export function aggregateCards(
  rule: JudgingRule,
  context: ScoringContext,
  cards: CardComputation[]
): AggregatedResult {
  if (cards.length === 0) throw new Error('没有可汇总的有效评分卡')
  if (cards.some((card) => card.mode !== rule.mode)) throw new Error('评分卡模式不一致')
  if (rule.mode === 'audition') {
    const breakerIds = context.breakers.map((item) => item.breakerId)
    const rows = breakerIds.map((breakerId) => {
      const exactValues = cards.map((card) => {
        const row = (card as AuditionCardComputation).rows.find((item) => item.breakerId === breakerId)
        if (!row) throw new Error('评分卡缺少选手成绩，无法汇总')
        return fromExactNumber(row.exact)
      })
      const exact = meanRationals(exactValues)
      return { breakerId, score: roundRational(exact, rule.decimals), exact: toExactNumber(exact) }
    })
    const highest = rows.reduce<Rational | null>((best, row) => {
      const value = fromExactNumber(row.exact)
      return best === null || compareRational(value, best) > 0 ? value : best
    }, null)
    const winners = rows
      .filter((row) => highest !== null && compareRational(fromExactNumber(row.exact), highest) === 0)
      .map((row) => row.breakerId)
    return {
      mode: 'audition',
      rows,
      outcome: { winnerBreakerIds: winners, tie: winners.length > 1 }
    }
  }
  if (rule.mode === 'versus') {
    const typed = cards as VersusCardComputation[]
    const red = meanRationals(typed.map((card) => fromExactNumber(card.redExact)))
    const blue = meanRationals(typed.map((card) => fromExactNumber(card.blueExact)))
    const margin = subtractRational(blue, red)
    const comparison = compareRational(margin, rational(0))
    const outcome = comparison > 0 ? 'blue' : comparison < 0 ? 'red' : 'tie'
    const redBreakerId = context.redBreakerId as string
    const blueBreakerId = context.blueBreakerId as string
    const winnerBreakerIds = outcome === 'red' ? [redBreakerId] : outcome === 'blue' ? [blueBreakerId] : []
    return {
      mode: 'versus',
      rows: [
        { breakerId: redBreakerId, score: roundRational(red, rule.decimals), exact: toExactNumber(red) },
        { breakerId: blueBreakerId, score: roundRational(blue, rule.decimals), exact: toExactNumber(blue) }
      ],
      versus: {
        redBreakerId,
        blueBreakerId,
        redExact: toExactNumber(red),
        blueExact: toExactNumber(blue),
        marginExact: toExactNumber(margin),
        outcome
      },
      outcome: { winnerBreakerIds, tie: outcome === 'tie' }
    }
  }
  const counts = context.breakers.map((breaker) => ({
    breakerId: breaker.breakerId,
    votes: (cards as VoteCardComputation[]).filter((card) => card.breakerId === breaker.breakerId).length
  }))
  const maxVotes = Math.max(...counts.map((item) => item.votes))
  const winners = counts.filter((item) => item.votes === maxVotes).map((item) => item.breakerId)
  return {
    mode: 'vote',
    rows: counts.map((item) => ({
      breakerId: item.breakerId,
      score: item.votes,
      exact: toExactNumber(rational(item.votes))
    })),
    vote: { counts },
    outcome: { winnerBreakerIds: winners, tie: winners.length > 1 }
  }
}

const setKey = (breakerIds: string[]): string => [...breakerIds].sort().join('|')

export function computeRanking(
  rule: JudgingRule,
  totals: { breakerId: string; exact: ExactNumber }[],
  decisions: TieDecision[] = []
): RankingResult {
  const summed = new Map<string, Rational>()
  for (const item of totals) {
    const current = summed.get(item.breakerId)
    const value = fromExactNumber(item.exact)
    summed.set(item.breakerId, current ? addRational(current, value) : value)
  }
  const sorted = [...summed.entries()].map(([breakerId, value]) => ({ breakerId, value }))
  sorted.sort((a, b) => {
    const comparison = compareRational(b.value, a.value)
    return comparison !== 0 ? comparison : a.breakerId.localeCompare(b.breakerId)
  })

  const decisionMap = new Map<string, string[]>()
  const blockers: RankingBlocker[] = []
  for (const decision of decisions) {
    if (!Array.isArray(decision.orderedBreakerIds) || decision.orderedBreakerIds.length < 2) {
      blockers.push({
        code: 'TIE_DECISION_INVALID',
        breakerIds: [],
        message: '并列裁决必须包含至少两名选手'
      })
      continue
    }
    const ids = decision.orderedBreakerIds
    if (new Set(ids).size !== ids.length) {
      blockers.push({ code: 'TIE_DECISION_INVALID', breakerIds: ids, message: '并列裁决中存在重复选手' })
      continue
    }
    const key = setKey(ids)
    if (decisionMap.has(key)) {
      blockers.push({ code: 'TIE_DECISION_INVALID', breakerIds: ids, message: '同一并列组不能重复裁决' })
      continue
    }
    decisionMap.set(key, ids)
  }

  const rows: RankingRow[] = []
  let position = 0
  while (position < sorted.length) {
    let end = position + 1
    while (end < sorted.length && compareRational(sorted[end].value, sorted[position].value) === 0) end += 1
    const group = sorted.slice(position, end)
    const baseRank = position + 1
    if (group.length === 1) {
      rows.push({
        breakerId: group[0].breakerId,
        score: roundRational(group[0].value, rule.decimals),
        exact: toExactNumber(group[0].value),
        rank: baseRank
      })
      position = end
      continue
    }
    const groupIds = group.map((item) => item.breakerId)
    const key = setKey(groupIds)
    const decision = decisionMap.get(key)
    const decisionValid = decision && decision.length === groupIds.length && decision.every((id) => groupIds.includes(id))
    if (!decisionValid) {
      blockers.push({
        code: 'TIE_UNRESOLVED',
        breakerIds: groupIds,
        message: `第 ${baseRank} 名存在并列，需要裁判长明确排序`
      })
      for (const item of group) {
        rows.push({
          breakerId: item.breakerId,
          score: roundRational(item.value, rule.decimals),
          exact: toExactNumber(item.value),
          rank: baseRank
        })
      }
    } else {
      decisionMap.delete(key)
      decision.forEach((breakerId, index) => {
        const item = group.find((entry) => entry.breakerId === breakerId) as (typeof group)[number]
        rows.push({
          breakerId: item.breakerId,
          score: roundRational(item.value, rule.decimals),
          exact: toExactNumber(item.value),
          rank: baseRank + index
        })
      })
    }
    position = end
  }
  if (decisionMap.size > 0) {
    for (const ids of decisionMap.values()) {
      blockers.push({ code: 'TIE_DECISION_INVALID', breakerIds: ids, message: '并列裁决与本场实际并列组不一致' })
    }
  }
  return { rows, blockers }
}
