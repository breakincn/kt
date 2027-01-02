import { useRef } from 'react'
import { formatScore } from '../format'
import { usePagedRows } from '../use-paged-rows'
import type { ScreenRanking, ScreenRankingRow } from '../screen-api'

type Row =
  | { key: string; type: 'scope'; scope: ScreenRanking }
  | { key: string; type: 'rank'; scope: ScreenRanking; row: ScreenRankingRow }

function toRows(scopes: ScreenRanking[]): Row[] {
  const rows: Row[] = []
  for (const scope of scopes) {
    rows.push({ key: `scope-${scope.id}`, type: 'scope', scope })
    for (const row of scope.rowsJson ?? []) {
      rows.push({ key: `rank-${scope.id}-${row.groupMemberId}`, type: 'rank', scope, row })
    }
  }
  return rows
}

export function RankingView({ data }: { data: ScreenRanking[] | null }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const probeRef = useRef<HTMLDivElement>(null)
  const rows = toRows(data ?? [])
  const { visibleRows, page, pageCount } = usePagedRows(rows, containerRef, probeRef)

  if (!data || data.length === 0) return <div className='screen-empty'>暂无排名</div>

  return (
    <>
      <div className='screen-list' ref={containerRef}>
        <div className='screen-row screen-rank-row screen-probe' ref={probeRef} aria-hidden='true'>
          <span className='screen-row-rank'>00</span>
          <span className='screen-row-name'>探针</span>
          <span className='screen-row-bib'>0000</span>
          <span className='screen-row-score'>000.00</span>
        </div>
        {visibleRows.map((row) =>
          row.type === 'scope' ? (
            <div key={row.key} className='screen-row screen-rank-row screen-row--scope'>
              <span className='screen-row-rank'>排名</span>
              <span className='screen-row-name'>{row.scope.scopeKey}</span>
              <span className='screen-row-bib'>
                {row.scope.status === 'locked' ? '已锁定' : '已确认'}
              </span>
              <span className='screen-row-score' />
            </div>
          ) : (
            <div
              key={row.key}
              className='screen-row screen-rank-row'
              data-top={row.row.rank <= 3 ? 'true' : 'false'}
            >
              <span className='screen-row-rank'>{row.row.rank}</span>
              <span className='screen-row-name'>{row.row.name}</span>
              <span className='screen-row-bib'>{row.row.bibNo}</span>
              <span className='screen-row-score'>{formatScore(row.row.score)}</span>
            </div>
          )
        )}
      </div>
      {pageCount > 1 ? (
        <div className='screen-pager'>
          {Array.from({ length: pageCount }, (_, index) => (
            <span key={index} className='screen-pager-dot' data-active={index === page ? 'true' : 'false'} />
          ))}
        </div>
      ) : null}
    </>
  )
}
