import { createAuditionDefault, createVersusDefault, createVoteDefault } from './judging-rule'
import {
  AuditionCardComputation,
  ScoringContext,
  VersusCardComputation,
  aggregateCards,
  computeRanking,
  evaluateCard
} from './scoring-engine'

const versusContext: ScoringContext = {
  battleId: 'battle-1',
  type: 'versus',
  breakers: [{ breakerId: 'red-1' }, { breakerId: 'blue-1' }],
  redBreakerId: 'red-1',
  blueBreakerId: 'blue-1'
}

const soloContext: ScoringContext = {
  battleId: 'battle-2',
  type: 'solo',
  breakers: [{ breakerId: 'a' }, { breakerId: 'b' }]
}

const versusCard = (ticks: Record<string, number>, redDeduction = 'none', blueDeduction = 'none') => ({
  mode: 'versus',
  dimensions: ticks,
  redDeduction,
  blueDeduction
})

describe('scoring engine', () => {
  it('computes an audition card and validates step/range', () => {
    const rule = createAuditionDefault()
    const result = evaluateCard(rule, soloContext, {
      mode: 'audition',
      athletes: [
        { breakerId: 'a', values: { dimension_1: 800 } },
        { breakerId: 'b', values: { dimension_1: 250 } }
      ]
    })
    expect((result.computed as AuditionCardComputation).rows.map((row) => row.score)).toEqual([80, 25])

    expect(() =>
      evaluateCard(rule, soloContext, {
        mode: 'audition',
        athletes: [
          { breakerId: 'a', values: { dimension_1: 1001 } },
          { breakerId: 'b', values: { dimension_1: 250 } }
        ]
      })
    ).toThrow(/范围/)
    expect(() =>
      evaluateCard(rule, soloContext, {
        mode: 'audition',
        athletes: [{ breakerId: 'a', values: { dimension_1: 800 } }]
      })
    ).toThrow(/每位选手/)
  })

  it('weights audition dimensions and aggregates cards before rounding', () => {
    const rule = createAuditionDefault([
      { name: '技巧', value: 60 },
      { name: '表现', value: 40 }
    ])
    const first = evaluateCard(rule, soloContext, {
      mode: 'audition',
      athletes: [
        { breakerId: 'a', values: { dimension_1: 800, dimension_2: 600 } },
        { breakerId: 'b', values: { dimension_1: 500, dimension_2: 500 } }
      ]
    })
    const second = evaluateCard(rule, soloContext, {
      mode: 'audition',
      athletes: [
        { breakerId: 'a', values: { dimension_1: 700, dimension_2: 500 } },
        { breakerId: 'b', values: { dimension_1: 600, dimension_2: 400 } }
      ]
    })
    const result = aggregateCards(rule, soloContext, [first.computed, second.computed])
    expect(result.rows.map((row) => row.score)).toEqual([67, 51])
  })

  it('implements zero-sum versus scoring and deduction attribution', () => {
    const rule = createVersusDefault('d5')
    const noDeduction = evaluateCard(
      rule,
      versusContext,
      versusCard({ technique: 100, variety: -50, creativity: 0, execution: 0, musicality: 0 })
    )
    const computed = noDeduction.computed as VersusCardComputation
    expect(computed.blueScore).toBe(10)
    expect(computed.redScore).toBe(5)
    expect(computed.margin).toBe(5)
    expect(computed.outcome).toBe('blue')

    const blueDeduction = evaluateCard(
      rule,
      versusContext,
      versusCard({ technique: 100, variety: -50, creativity: 0, execution: 0, musicality: 0 }, 'none', 'mild')
    ).computed as VersusCardComputation
    expect(blueDeduction.blueScore).toBe(7)
    expect(blueDeduction.margin).toBe(2)

    const redDeduction = evaluateCard(
      rule,
      versusContext,
      versusCard({ technique: 100, variety: -50, creativity: 0, execution: 0, musicality: 0 }, 'moderate', 'none')
    ).computed as VersusCardComputation
    expect(redDeduction.redScore).toBe(-1)
    expect(redDeduction.margin).toBe(11)
  })

  it('weights versus dimensions and averages each card equally', () => {
    const rule = createVersusDefault('d5', [
      { name: '技巧', value: 1 },
      { name: '表现', value: 3 }
    ])
    const first = evaluateCard(rule, versusContext, versusCard({ dimension_1: 100, dimension_2: -100 }))
    const second = evaluateCard(rule, versusContext, versusCard({ dimension_1: 0, dimension_2: 0 }))
    const single = first.computed as VersusCardComputation
    expect(single.blueScore).toBe(5)
    expect(single.redScore).toBe(15)
    expect(single.margin).toBe(-10)

    const aggregate = aggregateCards(rule, versusContext, [first.computed, second.computed])
    expect(aggregate.versus?.marginExact).toEqual({ num: '-5', den: '1' })
    expect(aggregate.outcome).toEqual({ winnerBreakerIds: ['red-1'], tie: false })
    expect(aggregate.rows.map((row) => row.score)).toEqual([7.5, 2.5])
  })

  it('keeps exact ties before rounding and resolves them only by decision', () => {
    const rule = createVersusDefault('d3')
    const first = evaluateCard(rule, versusContext, versusCard({ body: 100, soul: 0, mind: 0 }))
    const second = evaluateCard(rule, versusContext, versusCard({ body: -100, soul: 0, mind: 0 }))
    const aggregate = aggregateCards(rule, versusContext, [first.computed, second.computed])
    expect(aggregate.outcome).toEqual({ winnerBreakerIds: [], tie: true })
  })

  it('handles vote majority and ties', () => {
    const rule = createVoteDefault()
    const first = evaluateCard(rule, versusContext, { mode: 'vote', breakerId: 'red-1' })
    const second = evaluateCard(rule, versusContext, { mode: 'vote', breakerId: 'red-1' })
    const third = evaluateCard(rule, versusContext, { mode: 'vote', breakerId: 'blue-1' })
    expect(aggregateCards(rule, versusContext, [first.computed, second.computed, third.computed]).outcome).toEqual({
      winnerBreakerIds: ['red-1'],
      tie: false
    })
    expect(aggregateCards(rule, versusContext, [first.computed, third.computed]).outcome).toEqual({
      winnerBreakerIds: ['red-1', 'blue-1'],
      tie: true
    })
  })

  it('blocks ranking ties until a complete ordered decision exists', () => {
    const rule = createAuditionDefault()
    const totals = [
      { breakerId: 'a', exact: { num: '80', den: '1' } },
      { breakerId: 'b', exact: { num: '80', den: '1' } },
      { breakerId: 'c', exact: { num: '70', den: '1' } }
    ]
    const blocked = computeRanking(rule, totals)
    expect(blocked.blockers).toHaveLength(1)
    expect(blocked.rows.map((row) => row.rank)).toEqual([1, 1, 3])

    const resolved = computeRanking(rule, totals, [{ orderedBreakerIds: ['b', 'a'] }])
    expect(resolved.blockers).toEqual([])
    expect(resolved.rows.map((row) => `${row.breakerId}:${row.rank}`)).toEqual(['b:1', 'a:2', 'c:3'])
  })

  it('sums the same breaker across multiple audition battles', () => {
    const rule = createAuditionDefault()
    const ranking = computeRanking(rule, [
      { breakerId: 'a', exact: { num: '80', den: '1' } },
      { breakerId: 'b', exact: { num: '70', den: '1' } },
      { breakerId: 'a', exact: { num: '10', den: '1' } }
    ])
    expect(ranking.rows[0]).toMatchObject({ breakerId: 'a', score: 90, rank: 1 })
    expect(ranking.rows[1]).toMatchObject({ breakerId: 'b', score: 70, rank: 2 })
  })
})
