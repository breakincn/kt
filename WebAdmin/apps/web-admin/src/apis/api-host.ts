const STORAGE_KEY = 'apiHost'

const ENV_HOST = (import.meta.env.VITE_API_HOST as string | undefined) || ''

/** 把用户填写的后端地址规范成「协议 + 域名」，去掉结尾斜杠与多余的 /api */
export function normalizeApiHost(input: string): string {
  let host = String(input || '').trim()
  if (!host) return ''
  if (!/^https?:\/\//i.test(host)) host = 'https://' + host
  host = host.replace(/\/+$/, '')
  host = host.replace(/\/api$/i, '')
  return host
}

/** 构建时内置的默认后端地址（config/.env.production 的 VITE_API_HOST） */
export function getDefaultApiHost(): string {
  return normalizeApiHost(ENV_HOST)
}

/** 优先用登录页保存的地址，其次用构建时的 VITE_API_HOST */
export function getApiHost(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return normalizeApiHost(saved)
  } catch {
    // 隐私模式等场景下读不到 localStorage，退回环境变量
  }
  return normalizeApiHost(ENV_HOST)
}

export function setApiHost(input: string): string {
  const host = normalizeApiHost(input)
  try {
    if (host) localStorage.setItem(STORAGE_KEY, host)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 忽略写入失败
  }
  return host
}

/** 服务端全局前缀为 api */
export function getApiBaseUrl(): string {
  const host = getApiHost()
  return host ? host + '/api' : '/api'
}
