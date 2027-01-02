import { formatScore, phaseAliasLabel } from '../format'
import type { AggregatedResult, BattleSnapshot, ScreenScoreSheet, SnapshotBreaker } from '../screen-api'

function pickBreaker(snapshot: BattleSnapshot, breakerId: string | null): SnapshotBreaker | null {
  if (!breakerId) return null
  return snapshot.breakers.find((item) => item.breakerId === breakerId) ?? null
}

function rowScore(aggregate: AggregatedResult, breakerId: string | null): number | null {
  if (!breakerId) return null
  return aggregate.rows.find((row) => row.breakerId === breakerId)?.score ?? null
}

function rowVotes(aggregate: AggregatedResult, breakerId: string | null): number | null {
  if (!breakerId || !aggregate.vote) return null
  return aggregate.vote.counts.find((item) => item.breakerId === breakerId)?.votes ?? null
}

export function ScoreSheetView({ data }: { data: ScreenScoreSheet | null }) {
  if (!data) return <div className='screen-empty'>暂无成绩</div>

  const snapshot = data.battleSnapshot
  const aggregate = data.resultJson?.aggregate
  if (!aggregate) return <div className='screen-empty'>成绩尚未生成</div>

  const red = pickBreaker(snapshot, snapshot.redBreakerId)
  const blue = pickBreaker(snapshot, snapshot.blueBreakerId)
  const outcome = aggregate.versus?.outcome

  return (
    <>
      <div className='screen-head'>
        <div>
          <div className='screen-title'>
            {snapshot.eventName} · {snapshot.phaseName}
          </div>
          <div className='screen-sub'>
            {phaseAliasLabel(snapshot.phaseAlias)} · 第 {snapshot.battleIndex + 1} 场 · 成绩表
          </div>
        </div>
        <div className='screen-sub'>{data.status === 'locked' ? '已锁定' : '已确认'}</div>
      </div>

      <div className='screen-body'>
        <div className='screen-duel'>
          <ScoreSide
            side='red'
            breaker={red}
            score={rowScore(aggregate, snapshot.redBreakerId)}
            votes={rowVotes(aggregate, snapshot.redBreakerId)}
            winner={outcome === 'red'}
          />
          <div className='screen-vs'>VS</div>
          <ScoreSide
            side='blue'
            breaker={blue}
            score={rowScore(aggregate, snapshot.blueBreakerId)}
            votes={rowVotes(aggregate, snapshot.blueBreakerId)}
            winner={outcome === 'blue'}
          />
        </div>
      </div>

      {aggregate.outcome.tie ? <div className='screen-sub'>本场并列</div> : null}
    </>
  )
}

function ScoreSide({
  side,
  breaker,
  score,
  votes,
  winner
}: {
  side: 'red' | 'blue'
  breaker: SnapshotBreaker | null
  score: number | null
  votes: number | null
  winner: boolean
}) {
  return (
    <div className='screen-side' data-side={side} data-winner={winner ? 'true' : 'false'}>
      <div className='screen-side-name'>{breaker?.name || '待定'}</div>
      <div className='screen-side-bib'>{breaker?.bibNo ? `号码 ${breaker.bibNo}` : ''}</div>
      <div className='screen-side-score'>{formatScore(score)}</div>
      {votes !== null ? <div className='screen-side-bib'>{votes} 票</div> : null}
      {winner ? <div className='screen-side-bib'>胜</div> : null}
    </div>
  )
}
