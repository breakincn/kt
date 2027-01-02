import { useCallback, useState } from 'react'

/**
 * 最近一次选择的赛事持久化 key（跨页面、跨刷新共享，退出登录也不清）。
 * 各后台页面共用同一个赛事上下文，避免每切一个页面都要重选。
 */
const STORAGE_KEY = 'ktjw-admin-selected-match'

export function getStoredMatchId(): string | undefined {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value || undefined
  } catch {
    // 隐私模式等场景下 localStorage 不可用
    return undefined
  }
}

export function setStoredMatchId(matchId: string | undefined) {
  try {
    if (matchId) window.localStorage.setItem(STORAGE_KEY, matchId)
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 忽略写入失败
  }
}

/**
 * 记住并回显最近一次选择的赛事。
 * @param initialMatchId 优先级更高的初始赛事（如从 URL 上带过来的 matchId）
 */
export function useSelectedMatch(initialMatchId?: string): [string | undefined, (matchId: string | undefined) => void] {
  const [matchId, setMatchIdState] = useState<string | undefined>(() => {
    if (initialMatchId) {
      setStoredMatchId(initialMatchId)
      return initialMatchId
    }
    return getStoredMatchId()
  })

  const setMatchId = useCallback((next: string | undefined) => {
    setStoredMatchId(next)
    setMatchIdState(next)
  }, [])

  return [matchId, setMatchId]
}
