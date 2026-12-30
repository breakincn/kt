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
