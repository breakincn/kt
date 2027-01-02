import { phaseAliasLabel } from '../format'
import type { BattleSnapshot, ScreenLiveBattle, SnapshotBreaker } from '../screen-api'

function pickBreaker(snapshot: BattleSnapshot, breakerId: string | null): SnapshotBreaker | null {
  if (!breakerId) return null
  return snapshot.breakers.find((item) => item.breakerId === breakerId) ?? null
}

export function LiveBattleView({ data }: { data: ScreenLiveBattle | null }) {
  if (!data) return <div className='screen-empty'>暂无进行中的对战</div>

  const snapshot = data.battleSnapshot
  const red = pickBreaker(snapshot, snapshot.redBreakerId)
  const blue = pickBreaker(snapshot, snapshot.blueBreakerId)
  const submitted = data.tasks.filter((task) => task.status === 'submitted').length

  return (
    <>
      <div className='screen-head'>
        <div>
          <div className='screen-title'>
            {snapshot.eventName} · {snapshot.phaseName}
          </div>
          <div className='screen-sub'>
            {phaseAliasLabel(snapshot.phaseAlias)} · 第 {snapshot.battleIndex + 1} 场 · 第 {snapshot.roundIndex + 1} 轮
          </div>
        </div>
        <div className='screen-sub'>
          评分进度 {submitted}/{data.tasks.length}
        </div>
      </div>

      <div className='screen-body'>
        {snapshot.battleType === 'versus' ? (
          <div className='screen-duel'>
            <BreakerSide side='red' breaker={red} />
            <div className='screen-vs'>VS</div>
            <BreakerSide side='blue' breaker={blue} />
          </div>
        ) : (
          <div className='screen-duel screen-duel--solo'>
            <BreakerSide side='red' breaker={snapshot.breakers[0] ?? null} />
          </div>
        )}
      </div>

      {data.tasks.length > 0 ? (
        <div className='screen-judges'>
          {data.tasks.map((task) => (
            <div key={task.id} className='screen-judge' data-status={task.status}>
              <span className='screen-judge-dot' />
              {task.judgeName}
            </div>
          ))}
        </div>
      ) : null}
    </>
  )
}

function BreakerSide({ side, breaker }: { side: 'red' | 'blue'; breaker: SnapshotBreaker | null }) {
  return (
    <div className='screen-side' data-side={side}>
      <div className='screen-side-name'>{breaker?.name || '待定'}</div>
      <div className='screen-side-bib'>{breaker?.bibNo ? `号码 ${breaker.bibNo}` : ''}</div>
    </div>
  )
}
