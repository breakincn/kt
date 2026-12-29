const PHASE_TYPE_LABELS = {
  selection: '资格赛',
  qualification: '预选赛',
  roundRobin: '循环赛',
  knockout: '淘汰赛'
}

const PHASE_TYPE_OPTIONS = [
  { value: 'selection', label: '资格赛（海选）' },
  { value: 'qualification', label: '预选赛' },
  { value: 'roundRobin', label: '循环赛' },
  { value: 'knockout', label: '淘汰赛' }
]

const ALIAS_LABELS = {
  selection: '海选',
  qualification: '预选赛',
  roundRobin: '循环赛',
  golden: '决赛',
  bronze: '季军赛',
  semiFinal: '半决赛',
  quarterFinal: '8 强',
  top16: '16 强',
  top32: '32 强',
  top64: '64 强'
}

const EVENT_TYPE_OPTIONS = [
  { value: 'single', label: '单人' },
  { value: 'crew', label: '团体' }
]

const STYLE_OPTIONS = [
  { value: 'breaking', label: 'Breaking' },
  { value: 'popping', label: 'Popping' },
  { value: 'locking', label: 'Locking' },
  { value: 'routing', label: 'Routing' }
]

const OFFICIAL_FUNCTION_OPTIONS = [
  { value: 'chair', label: '主评审' },
  { value: 'headJudge', label: '裁判长' },
  { value: 'judge', label: '裁判' },
  { value: 'mc', label: '主持人' },
  { value: 'dj', label: 'DJ' }
]

const OFFICIAL_FUNCTION_LABELS = {
  chair: '主评审',
  headJudge: '裁判长',
  judge: '裁判',
  mc: '主持人',
  dj: 'DJ',
  callRoomOfficial: '叫号员',
  checkInOfficial: '检录员'
}

const GRADE_TYPE_OPTIONS = [
  { value: 'percentage', label: '百分制' },
  { value: 'vote', label: '投票制' }
]

const INPUT_FIELD_OPTIONS = [
  { value: 'realName', label: '真实姓名' },
  { value: 'phone', label: '手机号' },
  { value: 'idCardNumber', label: '身份证号' },
  { value: 'emergency', label: '紧急联系人' }
]

const REQUIRED_INPUT_FIELDS = ['realName', 'phone']

const MAX_CYPHER = { selection: 4, default: 2 }

function phaseTypeLabel(type) {
  return PHASE_TYPE_LABELS[type] || type || ''
}

function aliasLabel(alias) {
  return ALIAS_LABELS[alias] || alias || ''
}

function officialFunctionLabel(type) {
  return OFFICIAL_FUNCTION_LABELS[type] || type || ''
}

function optionLabel(options, value) {
  const found = (options || []).find(function (item) {
    return item.value === value
  })
  return found ? found.label : value || ''
}

function toInt(value) {
  const num = Number(value)
  return Number.isInteger(num) ? num : NaN
}

function pad(n) {
  return n < 10 ? '0' + n : String(n)
}

/* ------------------------------ 可编排分片 ------------------------------ */

function flattenSections(raw) {
  const events = Array.isArray(raw) ? raw : []
  const list = []
  events.forEach(function (event) {
    const groups = Array.isArray(event.sections) ? event.sections : []
    groups.forEach(function (group) {
      const items = Array.isArray(group) ? group : [group]
      items.forEach(function (section) {
        if (!section || !section.phaseId) return
        const phaseType = section.PhaseType || section.phaseType || ''
        const alias = section.alias || ''
        list.push({
          key: section.phaseId + ':' + alias,
          eventId: event.eventId || '',
          eventName: event.eventName || '',
          phaseId: section.phaseId,
          phaseName: section.phaseName || '',
          phaseType: phaseType,
          alias: alias,
          label:
            (event.eventName || '未命名赛项') +
            ' · ' +
            (section.phaseName || '未命名阶段') +
            (alias ? '（' + aliasLabel(alias) + '）' : '')
        })
      })
    })
  })
  return list
}

function indexSections(sections) {
  const map = {}
  ;(sections || []).forEach(function (section) {
    map[section.key] = section
  })
  return map
}

/* ------------------------------ 日期 ------------------------------ */

function parseServerDateTime(value) {
  if (!value) return { date: '', time: '' }
  const text = String(value)
    .trim()
    .replace('T', ' ')
    .replace(/\.\d+$/, '')
    .replace(/Z$/, '')
  const matched = text.match(/^(\d{4})-(\d{2})-(\d{2})\s?(\d{2}):(\d{2})/)
  if (matched) {
    return { date: matched[1] + '-' + matched[2] + '-' + matched[3], time: matched[4] + ':' + matched[5] }
  }
  const date = new Date(value)
  if (isNaN(date.getTime())) return { date: '', time: '' }
  return {
    date: date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()),
    time: pad(date.getHours()) + ':' + pad(date.getMinutes())
  }
}

function toIsoDateTime(date, time) {
  if (!date || !time) return ''
  return String(date).trim() + 'T' + String(time).trim() + ':00'
}

function defaultDate() {
  const now = new Date()
  return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate())
}

function isStartBeforeEnd(startDate, startTime, endDate, endTime) {
  const start = toIsoDateTime(startDate, startTime)
  const end = toIsoDateTime(endDate, endTime)
  if (!start || !end) return false
  return start <= end
}

/* ------------------------------ 阶段（赛制） ------------------------------ */

function planFromServer(plan) {
  const schema = (plan && plan.schema) || {}
  const grade = schema.grade || {}
  return {
    key: plan.id || 'new-' + Math.random().toString(36).slice(2, 10),
    id: plan.id || null,
    name: plan.name || '',
    type: plan.type || 'selection',
    lockedType: !!plan.id,
    promotion: schema.promotion === undefined || schema.promotion === null ? '' : schema.promotion,
    onFloor: schema.onFloor === undefined || schema.onFloor === null ? '' : schema.onFloor,
    rounds: schema.rounds === undefined || schema.rounds === null ? '' : schema.rounds,
    steps: (schema.steps || []).map(function (step) {
      return { rounds: step.rounds }
    }),
    gradeType: grade.type || 'percentage',
    dimensions: (grade.dimensions || []).map(function (dimension) {
      return { name: dimension.name || '', value: dimension.value }
    })
  }
}

function defaultPlan(type, index) {
  const dimension = { name: '综合表现', value: 100 }
  return {
    key: 'new-' + Date.now().toString(36) + '-' + index + '-' + Math.random().toString(36).slice(2, 8),
    id: null,
    name: phaseTypeLabel(type),
    type: type,
    lockedType: false,
    promotion: '',
    onFloor: '',
    rounds: '',
    steps: type === 'knockout' ? [{ rounds: 1 }, { rounds: 1 }] : [],
    gradeType: 'percentage',
    dimensions: [dimension]
  }
}

function validateGrade(plan) {
  const dimensions = plan.dimensions || []
  if (dimensions.length < 1 || dimensions.length > 5) return '评分维度需要 1 到 5 项'
  let total = 0
  for (let i = 0; i < dimensions.length; i++) {
    const dimension = dimensions[i]
    if (!String(dimension.name || '').trim()) return '第 ' + (i + 1) + ' 个评分维度缺少名称'
    const value = toInt(dimension.value)
    if (isNaN(value) || value <= 0) return '第 ' + (i + 1) + ' 个评分维度权重必须是正整数'
    total += value
  }
  if (total !== 100) return '评分维度权重合计必须等于 100（当前 ' + total + '）'
  if (plan.gradeType !== 'percentage' && plan.gradeType !== 'vote') return '评分方式无效'
  return ''
}

function validatePlan(plan) {
  if (!String(plan.name || '').trim()) return '阶段名称不能为空'
  const error = validateGrade(plan)
  if (error) return error
  if (plan.type === 'selection') {
    const promotion = toInt(plan.promotion)
    const onFloor = toInt(plan.onFloor)
    if (isNaN(promotion) || promotion <= 0) return '资格赛晋级人数必须是正整数'
    if (isNaN(onFloor) || onFloor < 1 || onFloor > 5) return '资格赛同台人数必须在 1 到 5 之间'
  } else if (plan.type === 'qualification') {
    const promotion = toInt(plan.promotion)
    const rounds = toInt(plan.rounds)
    if (isNaN(promotion) || promotion <= 0 || (promotion !== 1 && promotion % 2 !== 0)) {
      return '预选赛晋级人数必须是 1 或偶数'
    }
    if (isNaN(rounds) || rounds < 1 || rounds > 3) return '预选赛轮数必须是 1、2 或 3'
  } else if (plan.type === 'knockout') {
    const steps = plan.steps || []
    if (steps.length < 1 || steps.length > 6) return '淘汰赛层数必须在 1 到 6 之间'
    for (let i = 0; i < steps.length; i++) {
      const rounds = toInt(steps[i].rounds)
      if (isNaN(rounds) || rounds <= 0) return '淘汰赛第 ' + (i + 1) + ' 层轮数必须是正整数'
    }
  } else if (plan.type !== 'roundRobin') {
    return '阶段类型无效'
  }
  return ''
}

function validatePhases(phases) {
  const list = phases || []
  if (!list.length) return '至少需要一个阶段'
  for (let i = 0; i < list.length; i++) {
    const error = validatePlan(list[i])
    if (error) return '第 ' + (i + 1) + ' 个阶段：' + error
  }
  return ''
}

function buildFormatPlans(phases) {
  return (phases || []).map(function (plan) {
    const grade = {
      type: plan.gradeType || 'percentage',
      dimensions: (plan.dimensions || []).map(function (dimension) {
        return { name: String(dimension.name || '').trim(), value: toInt(dimension.value) }
      })
    }
    const base = {
      id: plan.id || null,
      name: String(plan.name || '').trim(),
      type: plan.type
    }
    if (plan.type === 'selection') {
      return Object.assign({}, base, {
        schema: { promotion: toInt(plan.promotion), onFloor: toInt(plan.onFloor), grade: grade }
      })
    }
    if (plan.type === 'qualification') {
      return Object.assign({}, base, {
        schema: { promotion: toInt(plan.promotion), rounds: toInt(plan.rounds), grade: grade }
      })
    }
    if (plan.type === 'knockout') {
      return Object.assign({}, base, {
        schema: {
          grade: grade,
          steps: (plan.steps || []).map(function (step) {
            return { rounds: toInt(step.rounds) }
          })
        }
      })
    }
    return Object.assign({}, base, { schema: { grade: grade } })
  })
}

function describePlan(plan) {
  const parts = [phaseTypeLabel(plan.type)]
  if (plan.type === 'selection') parts.push('晋级 ' + plan.promotion + ' 人 · 同台 ' + plan.onFloor + ' 人')
  if (plan.type === 'qualification') parts.push('晋级 ' + plan.promotion + ' 人 · ' + plan.rounds + ' 轮')
  if (plan.type === 'knockout') parts.push((plan.steps || []).length + ' 层')
  const dimensions = plan.dimensions || []
  if (dimensions.length) {
    parts.push(
      dimensions
        .map(function (dimension) {
          return dimension.name + ' ' + dimension.value
        })
        .join(' / ')
    )
  }
  return parts.join(' · ')
}

/* ------------------------------ 赛程编排 ------------------------------ */

function emptyUnit(index) {
  const date = defaultDate()
  return {
    key: 'unit-' + Date.now().toString(36) + '-' + index + '-' + Math.random().toString(36).slice(2, 8),
    id: '',
    status: 'new',
    startDate: date,
    startTime: '09:00',
    endDate: date,
    endTime: '10:00',
    sections: [],
    arenaName: '',
    referees: []
  }
}

function unitsFromServer(schedule, sectionsIndex) {
  const list = Array.isArray(schedule) ? schedule : []
  return list.map(function (unit, index) {
    const start = parseServerDateTime(unit.expectedStartFrom)
    const end = parseServerDateTime(unit.expectedEndAt)
    const arena = unit.arenaSchema || null
    return {
      key: unit.id || 'unit-server-' + index,
      id: unit.id || '',
      status: unit.status || 'new',
      startDate: start.date,
      startTime: start.time,
      endDate: end.date,
      endTime: end.time,
      sections: (unit.sections || []).map(function (section) {
        const found = (sectionsIndex || {})[section.phaseId + ':' + (section.alias || '')]
        return {
          key: section.phaseId + ':' + (section.alias || ''),
          phaseId: section.phaseId,
          alias: section.alias || '',
          cypher: section.cypher,
          eventId: found ? found.eventId : '',
          eventName: found ? found.eventName : '',
          phaseName: found ? found.phaseName : '',
          phaseType: found ? found.phaseType : ''
        }
      }),
      arenaName: arena ? arena.name || '' : '',
      referees: arena ? (arena.referees || []).map(function (row) { return (row || []).slice() }) : []
    }
  })
}

function unitTotalCypher(unit) {
  return (unit.sections || []).reduce(function (sum, section) {
    const cypher = toInt(section.cypher)
    return sum + (isNaN(cypher) ? 0 : cypher)
  }, 0)
}

function syncRefereeRows(unit) {
  const total = unitTotalCypher(unit)
  const rows = (unit.referees || []).slice(0, total)
  while (rows.length < total) rows.push([])
  unit.referees = rows
  return unit
}

function canAddSection(unit, section) {
  const sections = unit.sections || []
  if (sections.some(function (item) { return item.phaseId === section.phaseId && item.alias === section.alias })) {
    return '该阶段分片已在单元中'
  }
  if (section.eventId && sections.some(function (item) { return item.eventId === section.eventId })) {
    return '同一单元不能重复添加同一赛项的阶段'
  }
  const phaseType = sections.length ? sections[0].phaseType : section.phaseType
  if (phaseType && section.phaseType && phaseType !== section.phaseType) {
    return '同一单元内的阶段类型必须一致'
  }
  return ''
}

function validateUnit(unit, index) {
  const label = '单元 ' + (index + 1)
  const sections = unit.sections || []
  if (!sections.length) return label + ' 尚未添加阶段'
  if (!toIsoDateTime(unit.startDate, unit.startTime) || !toIsoDateTime(unit.endDate, unit.endTime)) {
    return label + ' 的起止时间不完整'
  }
  if (!isStartBeforeEnd(unit.startDate, unit.startTime, unit.endDate, unit.endTime)) {
    return label + ' 的结束时间不能早于开始时间'
  }
  let phaseType = ''
  const eventIds = {}
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i]
    const cypher = toInt(section.cypher)
    if (isNaN(cypher) || cypher < 1) return label + ' 的圈数必须是正整数'
    const currentType = section.phaseType || ''
    if (!phaseType) phaseType = currentType
    else if (currentType && currentType !== phaseType) return label + ' 内的阶段类型必须一致'
    if (section.eventId) {
      if (eventIds[section.eventId]) return label + ' 不能重复添加同一赛项的阶段'
      eventIds[section.eventId] = true
    }
  }
  const maxCypher = phaseType === 'selection' ? MAX_CYPHER.selection : MAX_CYPHER.default
  if (unitTotalCypher(unit) > maxCypher) return label + ' 的总圈数不能超过 ' + maxCypher
  if (!String(unit.arenaName || '').trim()) return label + ' 尚未填写舞台方案名称'
  const referees = unit.referees || []
  if (referees.length < unitTotalCypher(unit)) return label + ' 的舞台方案裁判组数不能少于总圈数'
  for (let i = 0; i < referees.length; i++) {
    if (!referees[i] || !referees[i].length) return label + ' 的第 ' + (i + 1) + ' 组裁判尚未选择'
  }
  return ''
}

function validateUnits(units, phaseOrderByEvent) {
  const list = units || []
  if (!list.length) return '至少需要一个单元'
  for (let i = 0; i < list.length; i++) {
    const error = validateUnit(list[i], i)
    if (error) return error
  }
  const order = phaseOrderByEvent || {}
  for (let i = 0; i < list.length; i++) {
    const sections = list[i].sections || []
    for (let j = 0; j < sections.length; j++) {
      const section = sections[j]
      const phases = order[section.eventId] || []
      const position = phases.indexOf(section.phaseId)
      if (position <= 0) continue
      const prevPhaseId = phases[position - 1]
      let foundEarlier = false
      for (let k = 0; k < i; k++) {
        if ((list[k].sections || []).some(function (item) { return item.phaseId === prevPhaseId })) {
          foundEarlier = true
          break
        }
      }
      if (!foundEarlier) return '单元 ' + (i + 1) + ' 的阶段需要前一阶段先排在更早的单元'
    }
  }
  return ''
}

function buildSchedulePlans(units) {
  return (units || []).map(function (unit) {
    return {
      id: null,
      expectedStartFrom: toIsoDateTime(unit.startDate, unit.startTime),
      expectedEndAt: toIsoDateTime(unit.endDate, unit.endTime),
      sections: (unit.sections || []).map(function (section) {
        return {
          id: null,
          phaseId: section.phaseId,
          alias: section.alias,
          cypher: toInt(section.cypher)
        }
      }),
      arenaSchema: String(unit.arenaName || '').trim()
        ? {
            name: String(unit.arenaName).trim(),
            referees: (unit.referees || []).map(function (row) {
              return (row || []).slice()
            })
          }
        : null
    }
  })
}

function summarizeGenerate(result) {
  const phases = (result && result.phases) || []
  const total = phases.reduce(function (sum, phase) {
    return sum + (Number(phase.battleCount) || 0)
  }, 0)
  const text = phases
    .map(function (phase) {
      return (phase.name || '阶段') + ' ' + (Number(phase.battleCount) || 0) + ' 场'
    })
    .join('，')
  return { total: total, text: text }
}

/* ------------------------------ 官员 ------------------------------ */

function groupOfficials(raw) {
  let source = {}
  if (Array.isArray(raw)) {
    raw.forEach(function (official) {
      const type = official.type || official.functionType || ''
      if (!source[type]) source[type] = []
      source[type].push(official)
    })
  } else if (raw && typeof raw === 'object') {
    source = raw
  }
  return Object.keys(source).map(function (type) {
    return {
      type: type,
      label: officialFunctionLabel(type),
      items: (source[type] || []).map(function (official) {
        return {
          id: official.id,
          name: official.name || '',
          title: official.title || '',
          country: official.country || ''
        }
      })
    }
  })
}

function buildOfficialPayload(form) {
  return {
    name: String(form.name || '').trim(),
    title: String(form.title || '').trim() || null,
    country: String(form.country || '').trim(),
    functionType: form.functionType || 'judge',
    avatar: null
  }
}

function buildEventPayload(form) {
  return {
    name: String(form.name || '').trim(),
    type: form.type || 'single',
    style: form.style || 'breaking',
    bibNoSpec: {
      prefix: String(form.prefix || '').trim() || null,
      suffix: String(form.suffix || '').trim() || null,
      startNo: toInt(form.startNo),
      endNo: toInt(form.endNo)
    }
  }
}

function validateEventForm(form) {
  if (!String(form.name || '').trim()) return '项目名称不能为空'
  const startNo = toInt(form.startNo)
  const endNo = toInt(form.endNo)
  if (isNaN(startNo) || isNaN(endNo)) return '号段起止必须是整数'
  if (startNo > endNo) return '号段起始不能大于结束'
  return ''
}

function buildMatchPayload(form) {
  return {
    name: String(form.name || '').trim(),
    visual: String(form.visual || '').trim() || null,
    competitionStartFrom: toIsoDateTime(form.startDate, form.startTime),
    competitionEndAt: toIsoDateTime(form.endDate, form.endTime),
    location: String(form.address || '').trim() ? { coordinate: null, address: String(form.address).trim() } : null,
    seasonId: form.seasonId || null
  }
}

function validateMatchForm(form) {
  if (!String(form.name || '').trim()) return '赛事名称不能为空'
  if (!toIsoDateTime(form.startDate, form.startTime) || !toIsoDateTime(form.endDate, form.endTime)) {
    return '比赛起止时间不完整'
  }
  if (!isStartBeforeEnd(form.startDate, form.startTime, form.endDate, form.endTime)) {
    return '比赛结束时间不能早于开始时间'
  }
  return ''
}

function buildSeasonPayload(form) {
  return {
    name: String(form.name || '').trim(),
    logo: String(form.logo || '').trim() || null,
    visual: String(form.visual || '').trim() || null
  }
}

/* ------------------------------ 报名活动 ------------------------------ */

function parseJsonArray(raw) {
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch (e) {
      return []
    }
  }
  return []
}

function defaultActivityForm() {
  const date = defaultDate()
  return {
    regStartDate: date,
    regStartTime: '00:00',
    regEndDate: date,
    regEndTime: '23:59',
    checkInStartDate: date,
    checkInStartTime: '09:00',
    checkInEndDate: date,
    checkInEndTime: '18:00',
    maxNumOfApps: '100',
    inputFields: REQUIRED_INPUT_FIELDS.slice()
  }
}

function activityFormFromServer(activity) {
  const source = activity || {}
  const registration = source.registrationDateSpan || {}
  const checkIn = source.checkInDateSpan || {}
  const regStart = parseServerDateTime(registration.startFrom)
  const regEnd = parseServerDateTime(registration.endAt)
  const checkInStart = parseServerDateTime(checkIn.startFrom)
  const checkInEnd = parseServerDateTime(checkIn.endAt)
  const fields = parseJsonArray(source.inputFields)
  return {
    regStartDate: regStart.date,
    regStartTime: regStart.time,
    regEndDate: regEnd.date,
    regEndTime: regEnd.time,
    checkInStartDate: checkInStart.date,
    checkInStartTime: checkInStart.time,
    checkInEndDate: checkInEnd.date,
    checkInEndTime: checkInEnd.time,
    maxNumOfApps:
      source.maxNumOfApps === undefined || source.maxNumOfApps === null ? '' : String(source.maxNumOfApps),
    inputFields: fields.length ? fields : REQUIRED_INPUT_FIELDS.slice()
  }
}

function validateActivityForm(form) {
  if (!toIsoDateTime(form.regStartDate, form.regStartTime) || !toIsoDateTime(form.regEndDate, form.regEndTime)) {
    return '报名起止时间不完整'
  }
  if (!isStartBeforeEnd(form.regStartDate, form.regStartTime, form.regEndDate, form.regEndTime)) {
    return '报名结束时间不能早于开始时间'
  }
  if (!toIsoDateTime(form.checkInStartDate, form.checkInStartTime) || !toIsoDateTime(form.checkInEndDate, form.checkInEndTime)) {
    return '检录起止时间不完整（未配置检录时间的活动不会生成参赛选手）'
  }
  if (!isStartBeforeEnd(form.checkInStartDate, form.checkInStartTime, form.checkInEndDate, form.checkInEndTime)) {
    return '检录结束时间不能早于开始时间'
  }
  const maxNumOfApps = toInt(form.maxNumOfApps)
  if (isNaN(maxNumOfApps) || maxNumOfApps < 1) return '人数上限必须是正整数'
  const fields = form.inputFields || []
  if (!fields.length) return '至少选择一个必填项'
  const missing = REQUIRED_INPUT_FIELDS.filter(function (field) {
    return fields.indexOf(field) < 0
  })
  if (missing.length) return '必填项必须包含真实姓名与手机号（报名页强制校验）'
  return ''
}

function buildActivityPayload(form, eventId) {
  return {
    eventId: eventId,
    maxNumOfApps: toInt(form.maxNumOfApps),
    requirement: { birthdayRequirement: null, teamMemberAmountRequirement: null, genderRequirement: null },
    registrationDateSpan: {
      startFrom: toIsoDateTime(form.regStartDate, form.regStartTime),
      endAt: toIsoDateTime(form.regEndDate, form.regEndTime)
    },
    checkInDateSpan: {
      startFrom: toIsoDateTime(form.checkInStartDate, form.checkInStartTime),
      endAt: toIsoDateTime(form.checkInEndDate, form.checkInEndTime)
    },
    inputFields: (form.inputFields || []).slice(),
    uploadFields: [],
    payment: { paymentType: 'free', fee: null },
    remark: null
  }
}

function findActivityOfEvent(activities, eventId) {
  const list = Array.isArray(activities) ? activities : []
  for (let i = 0; i < list.length; i++) {
    const activity = list[i]
    if (!activity) continue
    if (activity.eventId === eventId) return activity
    if (activity.event && activity.event.id === eventId) return activity
  }
  return null
}

module.exports = {
  PHASE_TYPE_LABELS,
  PHASE_TYPE_OPTIONS,
  ALIAS_LABELS,
  EVENT_TYPE_OPTIONS,
  STYLE_OPTIONS,
  OFFICIAL_FUNCTION_OPTIONS,
  OFFICIAL_FUNCTION_LABELS,
  GRADE_TYPE_OPTIONS,
  INPUT_FIELD_OPTIONS,
  REQUIRED_INPUT_FIELDS,
  phaseTypeLabel,
  aliasLabel,
  officialFunctionLabel,
  optionLabel,
  toInt,
  flattenSections,
  indexSections,
  parseServerDateTime,
  toIsoDateTime,
  defaultDate,
  isStartBeforeEnd,
  planFromServer,
  defaultPlan,
  validatePlan,
  validatePhases,
  buildFormatPlans,
  describePlan,
  emptyUnit,
  unitsFromServer,
  unitTotalCypher,
  syncRefereeRows,
  canAddSection,
  validateUnits,
  buildSchedulePlans,
  summarizeGenerate,
  groupOfficials,
  buildOfficialPayload,
  buildEventPayload,
  validateEventForm,
  buildMatchPayload,
  validateMatchForm,
  buildSeasonPayload,
  defaultActivityForm,
  activityFormFromServer,
  validateActivityForm,
  buildActivityPayload,
  findActivityOfEvent
}
