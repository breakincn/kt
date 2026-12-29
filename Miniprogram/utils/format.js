const STATE_META = {
  pending: { label: '待审核', cls: 'chip-warn' },
  approved: { label: '已通过', cls: 'chip-ok' },
  rejected: { label: '未通过', cls: 'chip-bad' },
  noShow: { label: '待检录', cls: 'chip-info' },
  checkedIn: { label: '已检录', cls: 'chip-ok' }
}

const EVENT_TYPE_LABELS = {
  single: '单人',
  crew: '团体'
}

const STYLE_LABELS = {
  breaking: 'Breaking',
  popping: 'Popping',
  locking: 'Locking',
  routing: 'Routing'
}

const MATCH_STATUS_LABELS = {
  new: '未开始',
  running: '进行中',
  finished: '已结束'
}

const INPUT_FIELD_LABELS = {
  realName: '真实姓名',
  phone: '手机号',
  idCardNumber: '身份证号',
  emergency: '紧急联系人'
}

const UPLOAD_FIELD_LABELS = {
  idCard: '身份证照片',
  insurance: '保险凭证'
}

const GENDER_LABELS = {
  male: '男',
  female: '女'
}

const SERVER_MESSAGE_MAP = {
  'You have already submitted an application': '你已提交过该活动报名，请勿重复提交',
  'Registration is not open or closed': '当前不在报名时间范围内',
  'Reach max applications': '报名名额已满',
  'Event is not new': '该比赛项目已开始，无法报名',
  'Invalid number of profiles': '报名人数不符合该项目的组别要求',
  'Event is not found': '比赛项目不存在',
  'Activity is not found': '报名活动不存在',
  'Athlete not found': '未找到运动员档案，请先完善个人资料',
  'Invalid phone number': '手机号格式不正确'
}

function toTimestamp(value) {
  if (!value) return 0
  const text = String(value).replace(/-/g, '/').replace('T', ' ').replace(/\.\d+$/, '')
  const ts = new Date(text).getTime()
  return isNaN(ts) ? 0 : ts
}

function pad(n) {
  return n < 10 ? '0' + n : '' + n
}

function formatDateTime(value) {
  if (!value) return ''
  const ts = toTimestamp(value)
  if (!ts) return String(value)
  const d = new Date(ts)
  return (
    d.getFullYear() +
    '-' +
    pad(d.getMonth() + 1) +
    '-' +
    pad(d.getDate()) +
    ' ' +
    pad(d.getHours()) +
    ':' +
    pad(d.getMinutes())
  )
}

function formatDate(value) {
  const text = formatDateTime(value)
  return text ? text.slice(0, 10) : ''
}

function formatDateRange(start, end) {
  const a = formatDate(start)
  const b = formatDate(end)
  if (!a && !b) return ''
  if (a && b && a === b) return a
  return (a || '?') + ' 至 ' + (b || '?')
}

function formatSpan(span) {
  if (!span || !span.startFrom || !span.endAt) return ''
  return formatDateTime(span.startFrom) + ' ~ ' + formatDateTime(span.endAt)
}

function registrationStatus(span) {
  if (!span || !span.startFrom || !span.endAt) {
    return { key: 'open', label: '可报名', cls: 'chip-ok', open: true }
  }
  const now = Date.now()
  const start = toTimestamp(span.startFrom)
  const end = toTimestamp(span.endAt)
  if (start && now < start) {
    return { key: 'notStart', label: '未开始', cls: 'chip-warn', open: false }
  }
  if (end && now > end) {
    return { key: 'closed', label: '已截止', cls: 'chip-gray', open: false }
  }
  return { key: 'open', label: '报名中', cls: 'chip-ok', open: true }
}

function stateMeta(state) {
  return STATE_META[state] || { label: state || '未知', cls: 'chip-gray' }
}

function eventTypeLabel(type) {
  return EVENT_TYPE_LABELS[type] || type || ''
}

function styleLabel(style) {
  return STYLE_LABELS[style] || style || ''
}

function matchStatusLabel(status) {
  return MATCH_STATUS_LABELS[status] || status || ''
}

function paymentText(payment) {
  if (!payment) return '免费'
  if (payment.paymentType === 'free') return '免费'
  if (payment.fee === null || payment.fee === undefined) return '收费'
  return '¥' + payment.fee
}

function requirementTexts(requirement, eventType) {
  const lines = []
  if (!requirement) return lines
  if (requirement.genderRequirement) {
    lines.push('性别要求：' + (GENDER_LABELS[requirement.genderRequirement] || requirement.genderRequirement))
  }
  const birthday = requirement.birthdayRequirement
  if (birthday && (birthday.startFrom || birthday.endAt)) {
    lines.push(
      '出生日期：' + (birthday.startFrom ? formatDate(birthday.startFrom) : '不限') + ' 至 ' + (birthday.endAt ? formatDate(birthday.endAt) : '不限')
    )
  }
  const amount = requirement.teamMemberAmountRequirement
  if (amount) {
    lines.push('队伍人数：' + amount.min + ' - ' + amount.max + ' 人')
  }
  if (eventType === 'single') {
    lines.push('组别：单人项目，仅需提交本人资料')
  } else if (eventType === 'crew') {
    lines.push('组别：团体项目，本次提交本人作为队伍成员档案')
  }
  return lines
}

function mapServerMessage(message) {
  if (!message) return '操作失败，请稍后重试'
  const text = String(message).trim()
  if (SERVER_MESSAGE_MAP[text]) return SERVER_MESSAGE_MAP[text]
  if (/duplicate/i.test(text)) return '数据已存在，请勿重复提交'
  return text
}

function safeUserText(value, fallback) {
  if (value === null || value === undefined) return fallback || ''
  const text = String(value).trim()
  return text || fallback || ''
}

function firstChar(value) {
  const text = String(value || '').trim()
  if (!text) return '开'
  return text.slice(0, 1).toUpperCase()
}

module.exports = {
  toTimestamp,
  formatDateTime,
  formatDate,
  formatDateRange,
  formatSpan,
  registrationStatus,
  stateMeta,
  eventTypeLabel,
  styleLabel,
  matchStatusLabel,
  paymentText,
  requirementTexts,
  mapServerMessage,
  safeUserText,
  firstChar,
  INPUT_FIELD_LABELS,
  UPLOAD_FIELD_LABELS
}
