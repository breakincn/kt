export const JUDGING_MODES = ['audition', 'versus', 'vote'] as const
export type JudgingMode = (typeof JUDGING_MODES)[number]

export const DEDUCTION_LEVELS = ['none', 'mild', 'moderate', 'severe'] as const
export type DeductionLevel = (typeof DEDUCTION_LEVELS)[number]

export interface DimensionRule {
  key: string
  name: string
  minTick: number
  maxTick: number
  stepTick: number
  weight: number
}

export interface DeductionRule {
  mildTick: number
  moderateTick: number
  severeTick: number
}

export interface JudgingRule {
  version: 1
  mode: JudgingMode
  scale: number
  dimensions: DimensionRule[]
  deductions?: DeductionRule
  aggregation: 'mean_cards'
  minValidCards: number
  requireAllCards: boolean
  decimals: number
  tiePolicy: 'block'
}

export interface RuleBlocker {
  code: string
  message: string
}

const DEFAULT_DEDUCTIONS: DeductionRule = {
  mildTick: 30,
  moderateTick: 60,
  severeTick: 100
}

const VERSUS_DIMENSIONS: Record<'d5' | 'd3', { key: string; name: string }[]> = {
  d5: [
    { key: 'technique', name: '技巧性' },
    { key: 'variety', name: '多样性' },
    { key: 'creativity', name: '创意性' },
    { key: 'execution', name: '完成度' },
    { key: 'musicality', name: '乐感' }
  ],
  d3: [
    { key: 'body', name: '身体' },
    { key: 'soul', name: '灵魂' },
    { key: 'mind', name: '思想' }
  ]
}

const versusDimension = (dimension: { key: string; name: string }, weight: number): DimensionRule => ({
  key: dimension.key,
  name: dimension.name,
  minTick: -200,
  maxTick: 200,
  stepTick: 1,
  weight
})

export function createAuditionDefault(
  dimensions: { name: string; value?: number }[] = [{ name: '综合表现', value: 100 }]
): JudgingRule {
  const validDimensions = dimensions.filter((d) => d.name && Number.isFinite(d.value ?? 0) && (d.value ?? 0) > 0)
  const source = validDimensions.length > 0 ? validDimensions : [{ name: '综合表现', value: 100 }]
  return {
    version: 1,
    mode: 'audition',
    scale: 10,
    dimensions: source.map((d, index) => ({
      key: `dimension_${index + 1}`,
      name: d.name,
      minTick: 250,
      maxTick: 1000,
      stepTick: 1,
      weight: Math.round(d.value ?? 100)
    })),
    aggregation: 'mean_cards',
    minValidCards: 1,
    requireAllCards: true,
    decimals: 2,
    tiePolicy: 'block'
  }
}

export function createVersusDefault(
  template: 'd5' | 'd3' = 'd5',
  dimensions: { name: string; value?: number }[] = []
): JudgingRule {
  const source =
    dimensions.length > 0
      ? dimensions.map((d, index) => ({ key: `dimension_${index + 1}`, name: d.name, weight: d.value ?? 1 }))
      : VERSUS_DIMENSIONS[template].map((d) => ({ ...d, weight: 1 }))
  return {
    version: 1,
    mode: 'versus',
    scale: 10,
    dimensions: source.map((d) => versusDimension({ key: d.key, name: d.name }, Math.round(d.weight))),
    deductions: { ...DEFAULT_DEDUCTIONS },
    aggregation: 'mean_cards',
    minValidCards: 1,
    requireAllCards: true,
    decimals: 2,
    tiePolicy: 'block'
  }
}

export function createVoteDefault(): JudgingRule {
  return {
    version: 1,
    mode: 'vote',
    scale: 1,
    dimensions: [],
    aggregation: 'mean_cards',
    minValidCards: 1,
    requireAllCards: true,
    decimals: 0,
    tiePolicy: 'block'
  }
}

export function resolveDefaultRule(input: {
  phaseType: string
  grade?: { type?: string; dimensions?: { name: string; value: number }[] }
}): JudgingRule {
  const grade = input.grade
  switch (input.phaseType) {
    case 'selection':
    case 'soloStandings':
      return createAuditionDefault(grade?.dimensions)
    case 'qualification':
    case 'roundRobin':
    case 'knockout':
      if (grade?.type === 'vote') return createVoteDefault()
      return createVersusDefault('d5', grade?.dimensions)
    default:
      throw new Error(`暂不支持该阶段的计分规则：${input.phaseType}`)
  }
}

export function validateJudgingRule(value: unknown): RuleBlocker[] {
  const blockers: RuleBlocker[] = []
  if (!value || typeof value !== 'object') {
    return [{ code: 'RULE_INVALID', message: '评分规则格式无效' }]
  }
  const rule = value as Partial<JudgingRule>
  if (!JUDGING_MODES.includes(rule.mode as JudgingMode)) {
    blockers.push({ code: 'RULE_MODE', message: '评分规则必须指定 audition、versus 或 vote' })
    return blockers
  }
  if (!Number.isInteger(rule.scale) || (rule.scale as number) <= 0) {
    blockers.push({ code: 'RULE_SCALE', message: '刻度比例必须是正整数' })
  }
  if (!Number.isInteger(rule.decimals) || (rule.decimals as number) < 0 || (rule.decimals as number) > 4) {
    blockers.push({ code: 'RULE_DECIMALS', message: '小数位必须是 0 到 4 的整数' })
  }
  if (rule.aggregation !== 'mean_cards') {
    blockers.push({ code: 'RULE_AGGREGATION', message: '仅支持按评分卡算分后再等权平均' })
  }
  if (rule.tiePolicy !== 'block') {
    blockers.push({ code: 'RULE_TIE_POLICY', message: '并列必须阻断并由裁判长裁决' })
  }
  if (!Number.isInteger(rule.minValidCards) || (rule.minValidCards as number) < 1) {
    blockers.push({ code: 'RULE_QUORUM', message: '最低有效评分卡数必须大于 0' })
  }
  if (typeof rule.requireAllCards !== 'boolean') {
    blockers.push({ code: 'RULE_QUORUM', message: '必须明确是否要求全部有效裁判提交' })
  }

  const dimensions = Array.isArray(rule.dimensions) ? rule.dimensions : []
  if (rule.mode === 'vote') {
    if (dimensions.length > 0) {
      blockers.push({ code: 'RULE_DIMENSIONS', message: '投票模式不能配置评分维度' })
    }
    return blockers
  }
  if (dimensions.length === 0 || dimensions.length > 8) {
    blockers.push({ code: 'RULE_DIMENSIONS', message: '评分维度数量必须在 1 到 8 之间' })
    return blockers
  }
  const keys = new Set<string>()
  dimensions.forEach((dimension, index) => {
    const label = `第 ${index + 1} 个维度`
    if (!/^[A-Za-z0-9_]+$/.test(dimension.key || '')) {
      blockers.push({ code: 'RULE_DIMENSION_KEY', message: `${label}的 key 只能包含字母、数字和下划线` })
    }
    if (keys.has(dimension.key)) {
      blockers.push({ code: 'RULE_DIMENSION_DUPLICATE', message: `${label}的 key 重复` })
    }
    keys.add(dimension.key)
    if (!dimension.name || !dimension.name.trim()) {
      blockers.push({ code: 'RULE_DIMENSION_NAME', message: `${label}缺少名称` })
    }
    const integers = [dimension.minTick, dimension.maxTick, dimension.stepTick, dimension.weight]
    if (!integers.every((v) => Number.isInteger(v))) {
      blockers.push({ code: 'RULE_DIMENSION_NUMBER', message: `${label}的刻度与权重必须是整数` })
      return
    }
    if (dimension.weight <= 0) {
      blockers.push({ code: 'RULE_DIMENSION_WEIGHT', message: `${label}的权重必须大于 0` })
    }
    if (dimension.stepTick <= 0 || dimension.minTick >= dimension.maxTick) {
      blockers.push({ code: 'RULE_DIMENSION_RANGE', message: `${label}的刻度范围无效` })
    } else if ((dimension.maxTick - dimension.minTick) % dimension.stepTick !== 0) {
      blockers.push({ code: 'RULE_DIMENSION_STEP', message: `${label}的步长无法整除刻度范围` })
    }
    if (rule.mode === 'versus' && (dimension.minTick !== -dimension.maxTick || dimension.maxTick <= 0)) {
      blockers.push({ code: 'RULE_VERSUS_CENTER', message: `${label}必须关于 0 对称` })
    }
    if (rule.mode === 'audition' && dimension.minTick < 0) {
      blockers.push({ code: 'RULE_AUDITION_MIN', message: `${label}的绝对分不能小于 0` })
    }
  })
  if (rule.mode === 'versus') {
    const deductions = rule.deductions
    if (!deductions) {
      blockers.push({ code: 'RULE_DEDUCTION', message: '对战规则必须配置行为扣分' })
    } else {
      const ticks = [deductions.mildTick, deductions.moderateTick, deductions.severeTick]
      if (!ticks.every((v) => Number.isInteger(v) && v >= 0)) {
        blockers.push({ code: 'RULE_DEDUCTION', message: '行为扣分必须是非负整数刻度' })
      } else if (!(deductions.mildTick <= deductions.moderateTick && deductions.moderateTick <= deductions.severeTick)) {
        blockers.push({ code: 'RULE_DEDUCTION_ORDER', message: '行为扣分必须按轻微、中等、严重递增' })
      }
    }
  }
  return blockers
}

export function deductionTick(rule: JudgingRule, level: DeductionLevel | undefined): number {
  if (!level || level === 'none') return 0
  if (!rule.deductions) return 0
  if (level === 'mild') return rule.deductions.mildTick
  if (level === 'moderate') return rule.deductions.moderateTick
  return rule.deductions.severeTick
}
