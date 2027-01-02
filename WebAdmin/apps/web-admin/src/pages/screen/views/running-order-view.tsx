import { useRef } from 'react'
import { formatTime, phaseAliasLabel, statusLabel } from '../format'
import { usePagedRows } from '../use-paged-rows'
import type { ScreenSection, ScreenUnit } from '../screen-api'

type Row =
  | { key: string; type: 'unit'; unit: ScreenUnit }
  | { key: string; type: 'section'; unit: ScreenUnit; section: ScreenSection }

function toRows(units: ScreenUnit[]): Row[] {
  const rows: Row[] = []
  for (const unit of units) {
    rows.push({ key: `unit-${unit.unitId}`, type: 'unit', unit })
    for (const section of unit.sections) {
      rows.push({ key: `section-${section.sectionId}`, type: 'section', unit, section })
    }
  }
  return rows
}

function unitTime(unit: ScreenUnit) {
  const from = formatTime(unit.actualStartFrom || unit.expectedStartFrom)
  const to = formatTime(unit.actualEndAt || unit.expectedEndAt)
  if (!from) return '待定'
  return to ? `${from} - ${to}` : from
}

export function RunningOrderView({ data }: { data: ScreenUnit[] | null }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const probeRef = useRef<HTMLDivElement>(null)
  const rows = toRows(data ?? [])
  const { visibleRows, page, pageCount } = usePagedRows(rows, containerRef, probeRef)

  if (!data || data.length === 0) return <div className='screen-empty'>暂无赛程</div>

  return (
    <>
      <div className='screen-list' ref={containerRef}>
        <div className='screen-row screen-unit-row screen-probe' ref={probeRef} aria-hidden='true'>
          <span className='screen-row-rank'>00</span>
          <span className='screen-row-name'>探针</span>
          <span className='screen-row-bib'>00:00 - 00:00</span>
        </div>
        {visibleRows.map((row) =>
          row.type === 'unit' ? (
            <div
              key={row.key}
              className='screen-row screen-unit-row'
              data-current={row.unit.status === 'running' ? 'true' : 'false'}
            >
              <span className='screen-row-rank'>{row.unit.index + 1}</span>
              <span className='screen-row-name'>
                第 {row.unit.index + 1} 单元 · {statusLabel(row.unit.status)}
              </span>
              <span className='screen-row-bib'>{unitTime(row.unit)}</span>
            </div>
          ) : (
            <div key={row.key} className='screen-row screen-unit-row screen-row--nested'>
              <span className='screen-row-rank'>{row.section.cypher}圈</span>
              <span className='screen-row-name'>
                {row.section.eventName} · {row.section.phaseName}
              </span>
              <span className='screen-row-bib'>
                {phaseAliasLabel(row.section.phaseAlias)} · {row.section.alias}
              </span>
            </div>
          )
        )}
      </div>
      {pageCount > 1 ? <Pager page={page} pageCount={pageCount} /> : null}
    </>
  )
}

function Pager({ page, pageCount }: { page: number; pageCount: number }) {
  return (
    <div className='screen-pager'>
      {Array.from({ length: pageCount }, (_, index) => (
        <span key={index} className='screen-pager-dot' data-active={index === page ? 'true' : 'false'} />
      ))}
    </div>
  )
}
