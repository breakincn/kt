import { useCallback, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import type { Socket } from 'socket.io-client'
import { fetchScreenContent, fetchScreenState, getSocketUrl } from './screen-api'
import type { ScreenContent, ScreenState } from './screen-api'

export type ConnectionStatus = 'connecting' | 'live' | 'polling' | 'offline'

// 兜底轮询间隔：推送只发通知，漏推或长连接断开时靠它自愈
const POLL_INTERVAL = 15000

let socket: Socket | null = null
let socketKey = ''

function acquireSocket(matchId: string, code: string): Socket {
  const key = `${matchId}::${code}`
  if (socket && socketKey === key) return socket
  socket?.disconnect()
  socket = io(getSocketUrl(), {
    auth: { matchId, code },
    transports: ['websocket', 'polling'],
    reconnection: true
  })
  socketKey = key
  return socket
}

function releaseSocket(instance: Socket) {
  if (socket === instance) {
    instance.disconnect()
    socket = null
    socketKey = ''
  }
}

export function useBoardFeed(matchId: string, code: string) {
  const [state, setState] = useState<ScreenState | null>(null)
  const [content, setContent] = useState<ScreenContent | null>(null)
  const [status, setStatus] = useState<ConnectionStatus>('connecting')
  const [removed, setRemoved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inFlight = useRef<AbortController | null>(null)

  const refresh = useCallback(async () => {
    inFlight.current?.abort()
    const controller = new AbortController()
    inFlight.current = controller
    try {
      const next = await fetchScreenContent(matchId, code, controller.signal)
      setContent(next)
      setError(null)
      setStatus((current) => (current === 'live' ? 'live' : 'polling'))
    } catch (cause) {
      if (controller.signal.aborted) return
      setError((cause as Error).message)
      setStatus('offline')
    }
  }, [matchId, code])

  useEffect(() => {
    if (!matchId || !code) return
    let disposed = false

    fetchScreenState(matchId, code)
      .then((next) => {
        if (disposed) return
        setState(next)
        setRemoved(false)
      })
      .catch((cause: Error) => {
        if (disposed) return
        // 屏幕编码或赛事标识无效时接口一律 404
        if (cause.message.includes('404')) setRemoved(true)
        else setError(cause.message)
      })

    const instance = acquireSocket(matchId, code)
    const onConnect = () => {
      setStatus('live')
      void refresh()
    }
    const onDisconnect = () => setStatus('polling')
    const onConnectError = () => setStatus('polling')
    const onReady = () => void refresh()
    const onDisplayChanged = () => void refresh()
    const onContentUpdated = () => void refresh()
    const onReset = () => setRemoved(true)

    instance.on('connect', onConnect)
    instance.on('disconnect', onDisconnect)
    instance.on('connect_error', onConnectError)
    instance.on('board:ready', onReady)
    instance.on('display:changed', onDisplayChanged)
    instance.on('content:updated', onContentUpdated)
    instance.on('board:reset', onReset)
    if (instance.connected) setStatus('live')

    void refresh()

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh()
    }, POLL_INTERVAL)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      disposed = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      inFlight.current?.abort()
      instance.off('connect', onConnect)
      instance.off('disconnect', onDisconnect)
      instance.off('connect_error', onConnectError)
      instance.off('board:ready', onReady)
      instance.off('display:changed', onDisplayChanged)
      instance.off('content:updated', onContentUpdated)
      instance.off('board:reset', onReset)
      releaseSocket(instance)
    }
  }, [matchId, code, refresh])

  return { state, content, status, removed, error, refresh }
}
