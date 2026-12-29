const test = require('node:test')
const assert = require('node:assert/strict')
const scoring = require('../packages/judge/common/scoring')
const util = require('../packages/judge/common/util')

const auditionRule = {
  version: 1,
  mode: 'audition',
  scale: 10,
  dimensions: [
    { key: 'dimension_1', name: '综合表现', minTick: 250, maxTick: 1000, stepTick: 1, weight: 100 }
  ],
  aggregation: 'mean_cards',
  minValidCards: 1,
  requireAllCards: true,
  decimals: 2,
  tiePolicy: 'block'
}

const weightedAuditionRule = Object.assign({}, auditionRule, {
  dimensions: [
    { key: 'dimension_1', name: '技巧', minTick: 250, maxTick: 1000, stepTick: 1, weight: 60 },
    { key: 'dimension_2', name: '表现', minTick: 250, maxTick: 1000, stepTick: 1, weight: 40 }
  ]
})

const versusRule = {
  version: 1,
  mode: 'versus',
  scale: 10,
  dimensions: [
    { key: 'technique', name: '技巧性', minTick: -200, maxTick: 200, stepTick: 1, weight: 1 },
    { key: 'variety', name: '多样性', minTick: -200, maxTick: 200, stepTick: 1, weight: 1 },
    { key: 'creativity', name: '创意性', minTick: -200, maxTick: 200, stepTick: 1, weight: 1 },
    { key: 'execution', name: '完成度', minTick: -200, maxTick: 200, stepTick: 1, weight: 1 },
    { key: 'musicality', name: '乐感', minTick: -200, maxTick: 200, stepTick: 1, weight: 1 }
  ],
  deductions: { mildTick: 30, moderateTick: 60, severeTick: 100 },
  aggregation: 'mean_cards',
  minValidCards: 1,
  requireAllCards: true,
  decimals: 2,
  tiePolicy: 'block'
}

const weightedVersusRule = Object.assign({}, versusRule, {
  dimensions: [
    { key: 'dimension_1', name: '技巧', minTick: -200, maxTick: 200, stepTick: 1, weight: 1 },
    { key: 'dimension_2', name: '表现', minTick: -200, maxTick: 200, stepTick: 1, weight: 3 }
  ]
})

const soloContext = { battleId: 'b1', type: 'solo', breakers: [{ breakerId: 'a' }, { breakerId: 'b' }] }
const versusContext = {
  battleId: 'b2',
  type: 'versus',
  breakers: [{ breakerId: 'red-1' }, { breakerId: 'blue-1' }],
  redBreakerId: 'red-1',
  blueBreakerId: 'blue-1'
}

test('audition preview matches server standard vectors', () => {
  const result = scoring.evaluateCard(auditionRule, soloContext, {
    mode: 'audition',
    athletes: [
      { breakerId: 'a', values: { dimension_1: 800 } },
      { breakerId: 'b', values: { dimension_1: 250 } }
    ]
  })
  assert.deepEqual(result.rows.map((row) => row.score), [80, 25])

  const weighted = scoring.evaluateCard(weightedAuditionRule, soloContext, {
    mode: 'audition',
    athletes: [
      { breakerId: 'a', values: { dimension_1: 800, dimension_2: 600 } },
      { breakerId: 'b', values: { dimension_1: 500, dimension_2: 500 } }
    ]
  })
  assert.deepEqual(weighted.rows.map((row) => row.score), [72, 50])
})

test('versus preview matches zero-sum and deduction attribution', () => {
  const input = {
    mode: 'versus',
    dimensions: { technique: 100, variety: -50, creativity: 0, execution: 0, musicality: 0 }
  }
  const plain = scoring.evaluateCard(versusRule, versusContext, input)
  assert.equal(plain.blueScore, 10)
  assert.equal(plain.redScore, 5)
  assert.equal(plain.margin, 5)
  assert.equal(plain.outcome, 'blue')

  const blueDed = scoring.evaluateCard(
    versusRule,
    versusContext,
    Object.assign({}, input, { blueDeduction: 'mild' })
  )
  assert.equal(blueDed.blueScore, 7)
  assert.equal(blueDed.margin, 2)

  const redDed = scoring.evaluateCard(
    versusRule,
    versusContext,
    Object.assign({}, input, { redDeduction: 'moderate' })
  )
  assert.equal(redDed.redScore, -1)
  assert.equal(redDed.margin, 11)
})

test('weighted versus preview matches server standard vector', () => {
  const result = scoring.evaluateCard(weightedVersusRule, versusContext, {
    mode: 'versus',
    dimensions: { dimension_1: 100, dimension_2: -100 },
    redDeduction: 'none',
    blueDeduction: 'none'
  })
  assert.equal(result.blueScore, 5)
  assert.equal(result.redScore, 15)
  assert.equal(result.margin, -10)
  assert.equal(result.outcome, 'red')
})

test('tie detection uses exact margin before rounding', () => {
  const rule = Object.assign({}, versusRule, {
    dimensions: [
      { key: 'a', name: 'A', minTick: -200, maxTick: 200, stepTick: 1, weight: 1 },
      { key: 'b', name: 'B', minTick: -200, maxTick: 200, stepTick: 1, weight: 99 }
    ],
    decimals: 2
  })
  const result = scoring.evaluateCard(rule, versusContext, {
    mode: 'versus',
    dimensions: { a: 1, b: 0 }
  })
  assert.equal(result.margin, 0)
  assert.equal(result.outcome, 'blue')
})

test('tick clamp and snap enforce integer steps and bounds', () => {
  assert.equal(scoring.snapTick(733, 250, 1000, 10), 730)
  assert.equal(scoring.snapTick(755, 250, 1000, 10), 760)
  assert.equal(scoring.snapTick(0, -200, 200, 1), 0)
  assert.equal(scoring.clampTick(1200, 250, 1000), 1000)
  assert.equal(scoring.clampTick(-999, -200, 200), -200)
  assert.equal(scoring.deductionTicks(versusRule, 'mild'), 30)
  assert.equal(scoring.deductionTicks(versusRule, 'severe'), 100)
  assert.equal(scoring.deductionTicks(versusRule, 'none'), 0)
})

test('util formatting helpers produce human readable units', () => {
  assert.equal(util.tickToNumber(800, 10), 80)
  assert.equal(util.tickToNumber(-150, 10), -15)
  assert.match(util.ruleSummary(auditionRule), /25–100 分/)
  assert.match(util.ruleSummary(versusRule), /-20 至 \+20/)
  assert.match(util.ruleSummary(versusRule), /3\/6\/10/)
  assert.equal(util.modeLabel('audition'), '海选评分')
  assert.equal(util.modeLabel('versus'), '红蓝对战')
  assert.equal(util.modeLabel('vote'), '胜负投票')
})
