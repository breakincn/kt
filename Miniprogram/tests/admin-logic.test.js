const test = require('node:test')
const assert = require('node:assert/strict')
const admin = require('../packages/admin/common/admin')

test('flattenSections flattens nested phase alias groups', () => {
  const raw = [
    {
      eventId: 'e1',
      eventName: 'Breaking',
      sections: [
        [{ phaseId: 'p1', phaseName: '资格赛', PhaseType: 'selection', alias: 'selection' }],
        [
          { phaseId: 'p2', phaseName: '淘汰赛', PhaseType: 'knockout', alias: 'semiFinal' },
          { phaseId: 'p2', phaseName: '淘汰赛', PhaseType: 'knockout', alias: 'golden' }
        ]
      ]
    }
  ]
  const list = admin.flattenSections(raw)
  assert.equal(list.length, 3)
  assert.deepEqual(
    list.map((item) => item.key),
    ['p1:selection', 'p2:semiFinal', 'p2:golden']
  )
  assert.equal(list[0].eventName, 'Breaking')
  assert.equal(list[2].alias, 'golden')
  assert.ok(list[2].label.includes('决赛'))
})

test('flattenSections tolerates flat sections and bad input', () => {
  const raw = [{ eventId: 'e1', eventName: 'Popping', sections: [{ phaseId: 'p1', phaseName: '预选赛', alias: 'qualification' }] }]
  assert.equal(admin.flattenSections(raw).length, 1)
  assert.deepEqual(admin.flattenSections(null), [])
  assert.deepEqual(admin.flattenSections([{ eventId: 'e1', sections: [[{ alias: 'selection' }]] }]), [])
})

test('date helpers convert between server strings and ISO8601', () => {
  assert.deepEqual(admin.parseServerDateTime('2026-12-29 09:30:00'), { date: '2026-12-29', time: '09:30' })
  assert.deepEqual(admin.parseServerDateTime('2026-12-29T09:30:00.000Z'), { date: '2026-12-29', time: '09:30' })
  assert.deepEqual(admin.parseServerDateTime(''), { date: '', time: '' })
  assert.equal(admin.toIsoDateTime('2026-12-29', '09:30'), '2026-12-29T09:30:00')
  assert.equal(admin.toIsoDateTime('', '09:30'), '')
  assert.ok(admin.isStartBeforeEnd('2026-12-29', '09:00', '2026-12-29', '10:00'))
  assert.ok(!admin.isStartBeforeEnd('2026-12-29', '10:00', '2026-12-29', '09:00'))
})

test('phase plans validate and build payloads per type', () => {
  const selection = admin.defaultPlan('selection', 0)
  selection.name = '资格赛'
  selection.promotion = 16
  selection.onFloor = 1
  assert.equal(admin.validatePhases([selection]), '')

  const built = admin.buildFormatPlans([selection])
  assert.equal(built.length, 1)
  assert.equal(built[0].id, null)
  assert.equal(built[0].type, 'selection')
  assert.deepEqual(built[0].schema.promotion, 16)
  assert.deepEqual(built[0].schema.onFloor, 1)
  assert.deepEqual(built[0].schema.grade, { type: 'percentage', dimensions: [{ name: '综合表现', value: 100 }] })

  const bad = admin.defaultPlan('qualification', 1)
  bad.promotion = 3
  bad.rounds = 4
  assert.ok(admin.validatePhases([bad]).includes('晋级人数'))
  bad.promotion = 8
  assert.ok(admin.validatePhases([bad]).includes('轮数'))
  bad.rounds = 1
  bad.dimensions = [{ name: '技巧', value: 60 }, { name: '表现', value: 30 }]
  assert.ok(admin.validatePhases([bad]).includes('合计必须等于 100'))
})

test('knockout plans carry steps and keep server ids', () => {
  const plan = admin.planFromServer({
    id: 'phase-1',
    name: '淘汰赛',
    type: 'knockout',
    schema: { grade: { type: 'vote', dimensions: [{ name: '胜负', value: 100 }] }, steps: [{ rounds: 1 }, { rounds: 1 }] }
  })
  assert.equal(plan.lockedType, true)
  assert.equal(plan.steps.length, 2)
  assert.equal(admin.validatePhases([plan]), '')
  const built = admin.buildFormatPlans([plan])
  assert.equal(built[0].id, 'phase-1')
  assert.deepEqual(built[0].schema.steps, [{ rounds: 1 }, { rounds: 1 }])
  assert.equal(built[0].schema.grade.type, 'vote')
})

function makeUnit(overrides) {
  const unit = admin.emptyUnit(0)
  unit.arenaName = '舞台 1'
  unit.referees = [['o1']]
  unit.sections = [
    {
      key: 'p1:selection',
      phaseId: 'p1',
      alias: 'selection',
      cypher: 1,
      eventId: 'e1',
      eventName: 'Breaking',
      phaseName: '资格赛',
      phaseType: 'selection'
    }
  ]
  return Object.assign(unit, overrides || {})
}

test('schedule units validate and build plans', () => {
  const unit = makeUnit()
  assert.equal(admin.validateUnits([unit], { e1: ['p1'] }), '')

  const plans = admin.buildSchedulePlans([unit])
  assert.equal(plans.length, 1)
  assert.equal(plans[0].id, null)
  assert.equal(plans[0].expectedStartFrom, unit.startDate + 'T09:00:00')
  assert.deepEqual(plans[0].sections, [{ id: null, phaseId: 'p1', alias: 'selection', cypher: 1 }])
  assert.deepEqual(plans[0].arenaSchema, { name: '舞台 1', referees: [['o1']] })
})

test('schedule units reject invalid cypher, arena and phase order', () => {
  const noSections = makeUnit({ sections: [] })
  assert.ok(admin.validateUnits([noSections], {}).includes('尚未添加阶段'))

  const tooManyCyphers = makeUnit()
  tooManyCyphers.sections[0].cypher = 5
  assert.ok(admin.validateUnits([tooManyCyphers], {}).includes('总圈数不能超过 4'))

  const missingReferees = makeUnit({ referees: [] })
  assert.ok(admin.validateUnits([missingReferees], {}).includes('裁判组数'))

  const emptyRow = makeUnit({ referees: [[]] })
  assert.ok(admin.validateUnits([emptyRow], {}).includes('尚未选择'))

  const laterPhase = makeUnit()
  laterPhase.sections[0].phaseId = 'p2'
  laterPhase.sections[0].phaseType = 'knockout'
  assert.ok(admin.validateUnits([laterPhase], { e1: ['p1', 'p2'] }).includes('前一阶段'))
})

test('section helpers guard duplicates and sync referee rows', () => {
  const unit = makeUnit()
  const same = { phaseId: 'p1', alias: 'selection', eventId: 'e1', phaseType: 'selection' }
  assert.ok(admin.canAddSection(unit, same).includes('已在单元中'))

  const otherEvent = { phaseId: 'p3', alias: 'selection', eventId: 'e1', phaseType: 'selection' }
  assert.ok(admin.canAddSection(unit, otherEvent).includes('同一赛项'))

  const otherType = { phaseId: 'p9', alias: 'golden', eventId: 'e2', phaseType: 'knockout' }
  assert.ok(admin.canAddSection(unit, otherType).includes('类型必须一致'))

  const fresh = { phaseId: 'p9', alias: 'golden', eventId: 'e2', phaseType: 'knockout' }
  const empty = makeUnit({ sections: [] })
  assert.equal(admin.canAddSection(empty, fresh), '')

  unit.sections[0].cypher = 2
  admin.syncRefereeRows(unit)
  assert.deepEqual(unit.referees, [['o1'], []])
  assert.equal(admin.unitTotalCypher(unit), 2)
})

test('unitsFromServer maps sections and arena schema', () => {
  const sectionsIndex = admin.indexSections(
    admin.flattenSections([
      { eventId: 'e1', eventName: 'Breaking', sections: [[{ phaseId: 'p1', phaseName: '资格赛', PhaseType: 'selection', alias: 'selection' }]] }
    ])
  )
  const units = admin.unitsFromServer(
    [
      {
        id: 'u1',
        status: 'new',
        expectedStartFrom: '2026-12-29 09:00:00',
        expectedEndAt: '2026-12-29 12:00:00',
        sections: [{ id: 's1', phaseId: 'p1', alias: 'selection', cypher: 2 }],
        arenaSchema: { name: '舞台 1', referees: [['o1'], ['o2']] }
      }
    ],
    sectionsIndex
  )
  assert.equal(units.length, 1)
  assert.equal(units[0].id, 'u1')
  assert.equal(units[0].startTime, '09:00')
  assert.equal(units[0].endTime, '12:00')
  assert.equal(units[0].sections[0].eventName, 'Breaking')
  assert.deepEqual(units[0].referees, [['o1'], ['o2']])
  assert.deepEqual(admin.unitsFromServer(null, {}), [])
})

test('summarizeGenerate reports phase battle counts', () => {
  const summary = admin.summarizeGenerate({
    phases: [
      { name: '资格赛', battleCount: 12 },
      { name: '淘汰赛', battleCount: 4 }
    ]
  })
  assert.equal(summary.total, 16)
  assert.equal(summary.text, '资格赛 12 场，淘汰赛 4 场')
  assert.equal(admin.summarizeGenerate(null).total, 0)
})

test('official, event, match and season payloads normalize input', () => {
  const official = admin.buildOfficialPayload({ name: ' 张三 ', title: '', country: ' CHN ', functionType: 'judge' })
  assert.deepEqual(official, { name: '张三', title: null, country: 'CHN', functionType: 'judge', avatar: null })

  const event = admin.buildEventPayload({ name: 'Breaking', type: 'single', style: 'breaking', prefix: '', suffix: 'A', startNo: '1', endNo: '100' })
  assert.deepEqual(event, {
    name: 'Breaking',
    type: 'single',
    style: 'breaking',
    bibNoSpec: { prefix: null, suffix: 'A', startNo: 1, endNo: 100 }
  })
  assert.equal(admin.validateEventForm({ name: 'x', startNo: '10', endNo: '1' }), '号段起始不能大于结束')

  const match = admin.buildMatchPayload({
    name: '分站赛',
    visual: '',
    startDate: '2026-12-29',
    startTime: '09:00',
    endDate: '2026-12-30',
    endTime: '18:00',
    address: ' 体育馆 ',
    seasonId: ''
  })
  assert.deepEqual(match, {
    name: '分站赛',
    visual: null,
    competitionStartFrom: '2026-12-29T09:00:00',
    competitionEndAt: '2026-12-30T18:00:00',
    location: { coordinate: null, address: '体育馆' },
    seasonId: null
  })
  assert.equal(admin.validateMatchForm({ name: 'x', startDate: '2026-12-29', startTime: '10:00', endDate: '2026-12-29', endTime: '09:00' }), '比赛结束时间不能早于开始时间')

  assert.deepEqual(admin.buildSeasonPayload({ name: ' 2026 赛季 ', logo: '', visual: 'https://x/y.png' }), {
    name: '2026 赛季',
    logo: null,
    visual: 'https://x/y.png'
  })
})

test('groupOfficials flattens grouped officials with labels', () => {
  const groups = admin.groupOfficials({
    judge: [{ id: 'o1', name: '张三', title: null, country: 'CHN' }],
    headJudge: [{ id: 'o2', name: '李四', title: '裁判长', country: 'CHN' }]
  })
  assert.equal(groups.length, 2)
  assert.equal(groups[0].label, '裁判')
  assert.equal(groups[1].items[0].name, '李四')
  assert.deepEqual(admin.groupOfficials(null), [])
})

test('activity form builds a free registration payload with check-in span', () => {
  const form = admin.defaultActivityForm()
  assert.equal(admin.validateActivityForm(form), '')

  const payload = admin.buildActivityPayload(form, 'event-1')
  assert.equal(payload.eventId, 'event-1')
  assert.equal(payload.maxNumOfApps, 100)
  assert.deepEqual(payload.requirement, {
    birthdayRequirement: null,
    teamMemberAmountRequirement: null,
    genderRequirement: null
  })
  assert.equal(payload.registrationDateSpan.startFrom, form.regStartDate + 'T00:00:00')
  assert.equal(payload.registrationDateSpan.endAt, form.regEndDate + 'T23:59:00')
  assert.equal(payload.checkInDateSpan.startFrom, form.checkInStartDate + 'T09:00:00')
  assert.equal(payload.checkInDateSpan.endAt, form.checkInEndDate + 'T18:00:00')
  assert.deepEqual(payload.inputFields, ['realName', 'phone'])
  assert.deepEqual(payload.uploadFields, [])
  assert.deepEqual(payload.payment, { paymentType: 'free', fee: null })
  assert.equal(payload.remark, null)
})

test('activity form rejects missing check-in span, bad limits and missing required fields', () => {
  const base = admin.defaultActivityForm()
  assert.ok(admin.validateActivityForm(Object.assign({}, base, { checkInStartDate: '' })).includes('检录'))
  assert.ok(
    admin.validateActivityForm(Object.assign({}, base, { regStartTime: '23:00', regEndTime: '00:00' })).includes('报名结束')
  )
  assert.ok(admin.validateActivityForm(Object.assign({}, base, { maxNumOfApps: '0' })).includes('人数上限'))
  assert.ok(admin.validateActivityForm(Object.assign({}, base, { inputFields: [] })).includes('至少选择'))
  assert.ok(admin.validateActivityForm(Object.assign({}, base, { inputFields: ['idCardNumber'] })).includes('真实姓名'))
})

test('activityFormFromServer maps spans, limits and input fields', () => {
  const form = admin.activityFormFromServer({
    maxNumOfApps: 64,
    inputFields: ['realName', 'phone', 'idCardNumber'],
    registrationDateSpan: { startFrom: '2026-12-29 08:00:00', endAt: '2026-12-30 20:00:00' },
    checkInDateSpan: { startFrom: '2026-12-31 09:00:00', endAt: '2026-12-31 18:00:00' }
  })
  assert.equal(form.regStartDate, '2026-12-29')
  assert.equal(form.regStartTime, '08:00')
  assert.equal(form.regEndTime, '20:00')
  assert.equal(form.checkInStartDate, '2026-12-31')
  assert.equal(form.checkInEndTime, '18:00')
  assert.equal(form.maxNumOfApps, '64')
  assert.deepEqual(form.inputFields, ['realName', 'phone', 'idCardNumber'])

  assert.deepEqual(admin.activityFormFromServer({ inputFields: '["realName","phone"]' }).inputFields, ['realName', 'phone'])
  assert.deepEqual(admin.activityFormFromServer({}).inputFields, ['realName', 'phone'])
})

test('findActivityOfEvent matches eventId or nested event object', () => {
  const list = [
    { id: 'a1', event: { id: 'e1' } },
    { id: 'a2', eventId: 'e2' }
  ]
  assert.equal(admin.findActivityOfEvent(list, 'e1').id, 'a1')
  assert.equal(admin.findActivityOfEvent(list, 'e2').id, 'a2')
  assert.equal(admin.findActivityOfEvent(list, 'e3'), null)
  assert.equal(admin.findActivityOfEvent(null, 'e1'), null)
})
