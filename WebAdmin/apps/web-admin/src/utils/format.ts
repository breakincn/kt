import dayjs from 'dayjs'

export function formatDateTime(value?: string | null): string {
  if (!value) return ''
  const parsed = dayjs(value)
  return parsed.isValid() ? parsed.format('YYYY-MM-DD HH:mm') : String(value)
}

/** 整点（分钟为 0）时只显示到小时，否则显示到分钟：2027-01-01 09 / 2027-01-01 09:30（秒不参与判断与展示） */
export function formatDateTimeBrief(value?: string | null): string {
  if (!value) return ''
  const parsed = dayjs(value)
  if (!parsed.isValid()) return String(value)
  return parsed.format(parsed.minute() === 0 ? 'YYYY-MM-DD HH' : 'YYYY-MM-DD HH:mm')
}

const MATCH_STATUS_LABELS: Record<string, string> = {
  new: '未开始',
  running: '进行中',
  finished: '已结束'
}

export function matchStatusLabel(status?: string | null): string {
  if (!status) return ''
  return MATCH_STATUS_LABELS[status] || status
}

/**
 * 按比赛时间窗口兜底计算赛事状态，与服务端 resolveMatchStatus 保持一致：
 * 服务端未部署按时间推导的版本时，后台也不会一直显示「未开始」。
 */
export function resolveMatchStatus(record: {
  status?: string | null
  competitionStartFrom?: string | null
  competitionEndAt?: string | null
}): string | null | undefined {
  if (!record.status) return record.status
  if (record.status === 'finished') return 'finished'
  const start = record.competitionStartFrom ? dayjs(record.competitionStartFrom).valueOf() : NaN
  const end = record.competitionEndAt ? dayjs(record.competitionEndAt).valueOf() : NaN
  const now = Date.now()
  if (Number.isFinite(end) && now > end) return 'finished'
  if (record.status === 'running') return 'running'
  if (Number.isFinite(start) && now >= start) return 'running'
  return 'new'
}

export const ROLE_LABELS: Record<string, string> = {
  admin: '系统管理员',
  tenantAdmin: '租户管理员',
  player: '选手',
  checkInOfficial: '检录员',
  callRoomOfficial: '叫号员',
  judge: '裁判',
  headJudge: '裁判长',
  chair: '主评审'
}

export const SUB_ROLE_LABELS: Record<string, string> = {
  eventOps: '赛事运营',
  enrollOps: '报名管理',
  scheduleOps: '赛程编排',
  viewer: '只读'
}

export const SUB_ROLE_DESCRIPTIONS: Record<string, string> = {
  eventOps: '赛季、赛事、赛事项目、赛事官员、赛事瞬间可增删改',
  enrollOps: '报名活动可增删改，报名申请可审批与签到',
  scheduleOps: '赛制、赛程、舞台方案、屏幕、评分标准可增删改，可生成场次',
  viewer: '除报名申请外的全部内容只读'
}

export const PERMISSION_LABELS: Record<string, string> = {
  'season:read': '查看赛季',
  'season:write': '编辑赛季',
  'match:read': '查看赛事',
  'match:write': '编辑赛事',
  'event:read': '查看赛事项目',
  'event:write': '编辑赛事项目',
  'official:read': '查看赛事官员',
  'official:write': '编辑赛事官员',
  'moment:read': '查看赛事瞬间',
  'moment:write': '编辑赛事瞬间',
  'activity:read': '查看报名活动',
  'activity:write': '编辑报名活动',
  'application:read': '查看报名申请',
  'application:approve': '审批报名申请',
  'application:checkin': '报名签到',
  'format:read': '查看赛制',
  'format:write': '编辑赛制',
  'schedule:read': '查看赛程',
  'schedule:write': '编辑赛程',
  'schedule:generate': '生成场次',
  'arena-schema:read': '查看舞台方案',
  'arena-schema:write': '编辑舞台方案',
  'board:read': '查看屏幕',
  'board:write': '编辑屏幕',
  'grade-schema:read': '查看评分标准',
  'grade-schema:write': '编辑评分标准',
  'upload:image': '上传图片'
}

export function permissionLabel(code: string): string {
  return PERMISSION_LABELS[code] || code
}

/* ------------------------------ 赛事项目 ------------------------------ */

export const EVENT_TYPE_LABELS: Record<string, string> = {
  single: '单人',
  crew: '团体'
}

export const DANCE_STYLE_LABELS: Record<string, string> = {
  breaking: 'Breaking',
  popping: 'Popping',
  locking: 'Locking',
  routing: 'Routing'
}

export const EVENT_STATUS_LABELS: Record<string, string> = {
  new: '未开始',
  running: '进行中',
  finished: '已结束'
}

export function eventTypeLabel(value?: string | null): string {
  return (value && EVENT_TYPE_LABELS[value]) || value || '—'
}

export function danceStyleLabel(value?: string | null): string {
  return (value && DANCE_STYLE_LABELS[value]) || value || '—'
}

export function eventStatusLabel(value?: string | null): string {
  return (value && EVENT_STATUS_LABELS[value]) || value || '—'
}

/* ------------------------------ 官员 ------------------------------ */

export const OFFICIAL_TYPE_LABELS: Record<string, string> = {
  dj: 'DJ',
  mc: 'MC',
  judge: '裁判',
  headJudge: '裁判长',
  chair: '主评审',
  callRoomOfficial: '叫号员',
  checkInOfficial: '检录员'
}

export function officialTypeLabel(value?: string | null): string {
  return (value && OFFICIAL_TYPE_LABELS[value]) || value || '—'
}

/* ------------------------------ 报名 ------------------------------ */

export const GENDER_LABELS: Record<string, string> = {
  male: '男',
  female: '女'
}

export const INPUT_FIELD_LABELS: Record<string, string> = {
  realName: '真实姓名',
  phone: '手机号',
  idCardNumber: '身份证号',
  emergency: '紧急联系人'
}

export const UPLOAD_FIELD_LABELS: Record<string, string> = {
  idCard: '身份证照片',
  insurance: '保险单'
}

export const PAYMENT_TYPE_LABELS: Record<string, string> = {
  free: '免费',
  custom: '自定义金额'
}

export const APPLICATION_STATE_LABELS: Record<string, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已退回',
  noShow: '未到场',
  checkedIn: '已检录'
}

export const APPLICATION_STATE_COLORS: Record<string, string> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
  noShow: 'default',
  checkedIn: 'processing'
}

export function applicationStateLabel(value?: string | null): string {
  return (value && APPLICATION_STATE_LABELS[value]) || value || '—'
}

/* ------------------------------ 赛制 / 赛程 ------------------------------ */

export const PHASE_TYPE_LABELS: Record<string, string> = {
  selection: '海选',
  qualification: '资格赛',
  roundRobin: '循环赛',
  knockout: '淘汰赛',
  sevenToSmoke: 'Seven to Smoke',
  countryBattle: '国家对抗',
  soloStandings: '个人积分'
}

export const PHASE_ALIAS_LABELS: Record<string, string> = {
  selection: '海选',
  qualification: '资格赛',
  roundRobin: '循环赛',
  golden: '决赛',
  bronze: '季军赛',
  semiFinal: '半决赛',
  quarterFinal: '八强赛',
  top16: '16 强',
  top32: '32 强',
  top64: '64 强'
}

export const GRADE_TYPE_LABELS: Record<string, string> = {
  percentage: '百分比打分',
  vote: '投票制'
}

export const RUNNING_STATUS_LABELS: Record<string, string> = {
  new: '未开始',
  ready: '就绪',
  running: '进行中',
  finished: '已结束'
}

export function phaseTypeLabel(value?: string | null): string {
  return (value && PHASE_TYPE_LABELS[value]) || value || '—'
}

export function phaseAliasLabel(value?: string | null): string {
  return (value && PHASE_ALIAS_LABELS[value]) || value || '—'
}

export function gradeTypeLabel(value?: string | null): string {
  return (value && GRADE_TYPE_LABELS[value]) || value || '—'
}

export function runningStatusLabel(value?: string | null): string {
  return (value && RUNNING_STATUS_LABELS[value]) || value || '—'
}

export function errorText(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback
}
