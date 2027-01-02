import { useSearchParams } from 'react-router-dom'
import { useBoardFeed } from './use-board-feed'
import type { ConnectionStatus } from './use-board-feed'
import { LiveBattleView } from './views/live-battle-view'
import { RankingView } from './views/ranking-view'
import { RunningOrderView } from './views/running-order-view'
import { ScoreSheetView } from './views/score-sheet-view'
import { StandbyView } from './views/standby-view'
import { WelcomeView } from './views/welcome-view'
import type {
  ScreenLiveBattle,
  ScreenRanking,
  ScreenScoreSheet,
  ScreenUnit,
  ScreenVisual
} from './screen-api'
import './screen.css'

const STATUS_TEXT: Record<ConnectionStatus, string> = {
  connecting: '连接中',
  live: '实时',
  polling: '轮询中',
  offline: '离线'
}

export function ScreenPage() {
  const [params] = useSearchParams()
  const matchId = params.get('matchId') ?? ''
  const code = params.get('code') ?? ''
  const { state, content, status, removed, error } = useBoardFeed(matchId, code)

  if (!matchId || !code) {
    return (
      <div className='screen-root'>
        <div className='screen-empty'>缺少 matchId 或 code 参数</div>
      </div>
    )
  }

  if (removed) {
    return (
      <div className='screen-root'>
        <div className='screen-empty'>该屏幕已被移除，请联系赛事工作人员</div>
      </div>
    )
  }

  return (
    <div className='screen-root'>
      <div className='screen-stage'>
        {content ? renderContent(content.kind, content.params.welcomeIndex, content.data) : null}
        {!content && error ? <div className='screen-empty'>加载失败：{error}</div> : null}
        {!content && !error ? <div className='screen-empty'>加载中…</div> : null}
        <div className='screen-status' data-status={status}>
          <span className='screen-status-dot' />
          {STATUS_TEXT[status]}
          {state?.boardName ? ` · ${state.boardName}` : ''}
        </div>
      </div>
    </div>
  )
}

function renderContent(kind: string, welcomeIndex: number | undefined, data: unknown) {
  switch (kind) {
    case 'welcome':
      return <WelcomeView data={data as ScreenVisual | null} index={welcomeIndex} />
    case 'runningOrder':
      return <RunningOrderView data={data as ScreenUnit[] | null} />
    case 'liveBattle':
      return <LiveBattleView data={data as ScreenLiveBattle | null} />
    case 'scoreSheet':
      return <ScoreSheetView data={data as ScreenScoreSheet | null} />
    case 'ranking':
      return <RankingView data={data as ScreenRanking[] | null} />
    case 'standby':
    default:
      return <StandbyView data={data as ScreenVisual | null} />
  }
}
