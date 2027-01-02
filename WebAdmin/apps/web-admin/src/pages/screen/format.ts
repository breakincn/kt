export function formatDateTime(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

/** 分数最多保留两位小数，避免 85.5 显示成 85.50000000001 */
export function formatScore(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '-'
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, '')
}

export const PHASE_ALIAS_LABEL: Record<string, string> = {
  selection: '海选',
  qualification: '资格赛',
  roundRobin: '循环赛',
  top64: '64 强',
  top32: '32 强',
  top16: '16 强',
  quarterFinal: '8 强',
  semiFinal: '半决赛',
  bronze: '季军赛',
  golden: '决赛'
}

export function phaseAliasLabel(alias: string | string[] | null | undefined): string {
  if (!alias) return ''
  const key = Array.isArray(alias) ? alias[0] : alias
  return PHASE_ALIAS_LABEL[key] ?? key
}

export const STATUS_LABEL: Record<string, string> = {
  new: '未开始',
  ready: '准备中',
  running: '进行中',
  finished: '已结束'
}

export function statusLabel(status: string | null | undefined): string {
  if (!status) return ''
  return STATUS_LABEL[status] ?? status
}
