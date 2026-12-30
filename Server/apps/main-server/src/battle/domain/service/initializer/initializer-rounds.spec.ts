import { PhaseSchemaFactory } from '../../factory/phase-schema.factory'
import { PhaseFactory } from '../../factory/phase.factory'
import { ParticipantFactory } from '../../factory/participant.factory'
import { ParticipantTypeEnum } from '../../model/participant.entity'
import { PhaseTypeEnum } from '../../../type/phase-type.enum'
import { RunningStatusEnum } from '../../../type/running-status.enum'
import { KnockoutInitializer } from './knockout.initializer'
import { QualificationInitializer } from './qualification.initializer'
import { RoundRobinInitializer } from './round-robin.initializer'

const grade = { type: 'percentage', dimensions: [{ name: '综合表现', value: 100 }] }

function makeParticipants(count: number) {
  return Array.from({ length: count }, (_unused, index) =>
    ParticipantFactory.create({
      id: null,
      name: `选手${index + 1}`,
      bibNo: String(index + 1),
      isExempt: false,
      initialRank: index + 1,
      type: ParticipantTypeEnum.INDIVIDUAL,
      representId: `rep-${index + 1}`,
      athletes: [],
      eventId: 'event-1'
    })
  )
}

function makePhase(type: PhaseTypeEnum, schema: any) {
  return PhaseFactory.create({
    id: null,
    name: '阶段',
    index: 0,
    status: RunningStatusEnum.NEW,
    type,
    schema,
    eventId: 'event-1',
    formatId: 'format-1',
    groups: []
  })
}

describe('versus initializers create scoring rounds', () => {
  it('qualification creates schema.rounds rounds per battle', async () => {
    const schema = PhaseSchemaFactory.createQualificationSchema({ promotion: 2, rounds: 2, grade } as any)
    const phase = makePhase(PhaseTypeEnum.QUALIFICATION, schema)
    await new QualificationInitializer().initializePhase([makeParticipants(4)], phase)
    const battles = phase.groups.flatMap((group) => group.battles)
    expect(battles.length).toBe(1)
    battles.forEach((battle) => expect(battle.rounds.map((round) => round.index)).toEqual([0, 1]))
  })

  it('round robin creates one round per battle', async () => {
    const schema = PhaseSchemaFactory.createRoundRobinSchema({ grade } as any)
    const phase = makePhase(PhaseTypeEnum.ROUND_ROBIN, schema)
    await new RoundRobinInitializer().initializePhase([makeParticipants(16)], phase)
    const battles = phase.groups.flatMap((group) => group.battles)
    expect(battles.length).toBe(24)
    battles.forEach((battle) => expect(battle.rounds.length).toBe(1))
  })

  it('knockout creates one round per battle and keeps the layer alias', async () => {
    const schema = PhaseSchemaFactory.createKnockoutSchema({ steps: [{ rounds: 1 }, { rounds: 1 }], grade } as any)
    const phase = makePhase(PhaseTypeEnum.KNOCKOUT, schema)
    await new KnockoutInitializer().initializePhase([makeParticipants(2)], phase)
    const battles = phase.groups.flatMap((group) => group.battles)
    expect(battles.length).toBeGreaterThan(0)
    battles.forEach((battle) => {
      expect(battle.rounds.length).toBe(1)
      expect(battle.phaseAlias).not.toBe('qualification')
    })
  })
})
