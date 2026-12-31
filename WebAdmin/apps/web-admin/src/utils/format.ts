import dayjs from 'dayjs'

export function formatDateTime(value?: string | null): string {
  if (!value) return ''
  const parsed = dayjs(value)
  return parsed.isValid() ? parsed.format('YYYY-MM-DD HH:mm') : String(value)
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
