import {
  createAuditionDefault,
  createVersusDefault,
  createVoteDefault,
  resolveDefaultRule,
  validateJudgingRule
} from './judging-rule'

describe('judging rule', () => {
  it('creates the default versus D5 rule', () => {
    const rule = createVersusDefault('d5')
    expect(rule.mode).toBe('versus')
    expect(rule.dimensions.map((item) => item.key)).toEqual([
      'technique',
      'variety',
      'creativity',
      'execution',
      'musicality'
    ])
    expect(rule.dimensions.every((item) => item.minTick === -200 && item.maxTick === 200)).toBe(true)
    expect(rule.deductions).toEqual({ mildTick: 30, moderateTick: 60, severeTick: 100 })
    expect(validateJudgingRule(rule)).toEqual([])
  })

  it('supports D3 and custom versus dimensions', () => {
    expect(createVersusDefault('d3').dimensions.map((item) => item.key)).toEqual(['body', 'soul', 'mind'])
    const custom = createVersusDefault('d5', [
      { name: '技巧', value: 60 },
      { name: '表现', value: 40 }
    ])
    expect(custom.dimensions).toHaveLength(2)
    expect(custom.dimensions.map((item) => item.weight)).toEqual([60, 40])
    expect(validateJudgingRule(custom)).toEqual([])
  })

  it('creates valid audition and vote defaults', () => {
    const audition = createAuditionDefault()
    expect(audition.dimensions[0]).toMatchObject({ minTick: 250, maxTick: 1000, stepTick: 1 })
    expect(validateJudgingRule(audition)).toEqual([])

    const vote = createVoteDefault()
    expect(vote.dimensions).toEqual([])
    expect(validateJudgingRule(vote)).toEqual([])
  })

  it('resolves defaults from phase type and grade', () => {
    expect(resolveDefaultRule({ phaseType: 'selection' }).mode).toBe('audition')
    expect(resolveDefaultRule({ phaseType: 'knockout', grade: { type: 'vote' } }).mode).toBe('vote')
    expect(resolveDefaultRule({ phaseType: 'knockout', grade: { type: 'percentage' } }).mode).toBe('versus')
    expect(() => resolveDefaultRule({ phaseType: 'countryBattle' })).toThrow()
  })

  it('rejects malformed rules and asymetric versus dimensions', () => {
    const rule = createVersusDefault('d5')
    rule.dimensions[0].minTick = -100
    expect(validateJudgingRule(rule).some((item) => item.code === 'RULE_VERSUS_CENTER')).toBe(true)

    const badScale = createAuditionDefault()
    badScale.scale = 0
    expect(validateJudgingRule(badScale).some((item) => item.code === 'RULE_SCALE')).toBe(true)

    const missingDeduction = createVersusDefault('d5')
    delete missingDeduction.deductions
    expect(validateJudgingRule(missingDeduction).some((item) => item.code === 'RULE_DEDUCTION')).toBe(true)
  })
})
