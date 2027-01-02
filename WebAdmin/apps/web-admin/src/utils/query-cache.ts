/** 下拉候选的内存缓存：默认 5 分钟，写操作与登录态变化时手动失效 */

const store = new Map<string, { value: unknown; expiresAt: number }>()

export const QUERY_CACHE_TTL = 5 * 60 * 1000

export function readQueryCache<T>(key: string): { value: T } | null {
  const hit = store.get(key)
  if (!hit) return null
  if (hit.expiresAt <= Date.now()) {
    store.delete(key)
    return null
  }
  return { value: hit.value as T }
}

export function writeQueryCache<T>(key: string, value: T, ttl = QUERY_CACHE_TTL): void {
  store.set(key, { value, expiresAt: Date.now() + ttl })
}

/** 按键前缀整片失效，例如 invalidateQueryCache('season:') */
export function invalidateQueryCache(prefix: string): void {
  for (const key of Array.from(store.keys())) {
    if (key.startsWith(prefix)) store.delete(key)
  }
}

export function clearQueryCache(): void {
  store.clear()
}

export const seasonOptionsKey = (name: string) => `season:options:${JSON.stringify(name.trim())}`

/** 赛季管理页按名称搜索的候选（value 是名称，与赛事页按 id 的候选分开缓存） */
export const seasonNameOptionsKey = (name: string) =>
  `season:name-options:${JSON.stringify(name.trim())}`

/** 新建 / 编辑赛事弹窗里的赛季下拉（perPage 50），与搜索候选分开缓存 */
export const seasonListKey = () => 'season:list'

export const matchOptionsKey = (name: string, seasonId?: string) =>
  `match:options:${JSON.stringify([seasonId ?? null, name.trim()])}`
