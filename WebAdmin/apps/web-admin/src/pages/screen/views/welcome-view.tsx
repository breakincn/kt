import { formatDate, formatTime } from '../format'
import { WELCOME_TEMPLATE_COUNT } from '../welcome-templates'
import type { ScreenVisual } from '../screen-api'

/**
 * 八套欢迎页各自有独立的构图与信息层级，不共用版式只换配色。
 * welcomeIndex 越界或缺失时回落到第 1 套。
 */
const TEMPLATES = [
  FullBleedTemplate,
  CrestTemplate,
  PosterTemplate,
  TimeBlockTemplate,
  TriColumnTemplate,
  MinimalTemplate,
  BannerTemplate,
  DiagonalTemplate
]

export function WelcomeView({ data, index }: { data: ScreenVisual | null; index?: number }) {
  if (!data) return <div className='screen-empty'>暂无赛事信息</div>
  const Template = TEMPLATES[Math.min(Math.max(index ?? 1, 1), WELCOME_TEMPLATE_COUNT) - 1]
  return <Template data={data} />
}

function FullBleedTemplate({ data }: { data: ScreenVisual }) {
  return (
    <div className='screen-welcome screen-welcome--fullbleed'>
      {data.visual ? <img className='screen-welcome-bg' src={data.visual} alt='' /> : null}
      <div className='screen-welcome-scrim' />
      <div className='screen-welcome-overlay'>
        <div className='screen-welcome-eyebrow'>{data.seasonName}</div>
        <div className='screen-welcome-headline'>{data.matchName}</div>
        <div className='screen-welcome-foot'>{formatDate(data.competitionStartFrom)}</div>
      </div>
    </div>
  )
}

function CrestTemplate({ data }: { data: ScreenVisual }) {
  return (
    <div className='screen-welcome screen-welcome--crest'>
      <div className='screen-welcome-crest-rule' />
      {data.seasonLogo ? <img className='screen-welcome-crest-logo' src={data.seasonLogo} alt='' /> : null}
      <div className='screen-welcome-crest-name'>{data.matchName}</div>
      <div className='screen-welcome-crest-rule' />
      <div className='screen-welcome-crest-date'>{formatDate(data.competitionStartFrom)}</div>
    </div>
  )
}

function PosterTemplate({ data }: { data: ScreenVisual }) {
  return (
    <div className='screen-welcome screen-welcome--poster'>
      <div className='screen-welcome-poster-text'>
        <div className='screen-welcome-poster-season'>{data.seasonName}</div>
        <div className='screen-welcome-poster-name'>{data.matchName}</div>
        <div className='screen-welcome-poster-date'>{formatDate(data.competitionStartFrom)}</div>
      </div>
      <div className='screen-welcome-poster-art'>
        {data.visual ? <img src={data.visual} alt='' /> : null}
      </div>
    </div>
  )
}

function TimeBlockTemplate({ data }: { data: ScreenVisual }) {
  const start = new Date(data.competitionStartFrom)
  const valid = !Number.isNaN(start.getTime())
  return (
    <div className='screen-welcome screen-welcome--timeblock'>
      <div className='screen-welcome-timeblock-season'>{data.seasonName}</div>
      <div className='screen-welcome-timeblock-name'>{data.matchName}</div>
      <div className='screen-welcome-timeblock-cells'>
        <div className='screen-welcome-timeblock-cell'>
          <b>{valid ? formatDate(data.competitionStartFrom) : '--'}</b>
          <span>开赛日期</span>
        </div>
        <div className='screen-welcome-timeblock-cell'>
          <b>{valid ? formatTime(data.competitionStartFrom) : '--'}</b>
          <span>开赛时间</span>
        </div>
        <div className='screen-welcome-timeblock-cell'>
          <b>{valid ? formatTime(data.competitionEndAt) : '--'}</b>
          <span>预计结束</span>
        </div>
      </div>
      <div className='screen-welcome-timeblock-note'>即将开始</div>
    </div>
  )
}

function TriColumnTemplate({ data }: { data: ScreenVisual }) {
  return (
    <div className='screen-welcome screen-welcome--tricolumn'>
      <div className='screen-welcome-tricolumn-art'>
        {data.visual ? <img src={data.visual} alt='' /> : null}
      </div>
      <div className='screen-welcome-tricolumn-cols'>
        <div className='screen-welcome-tricolumn-col'>
          <span>赛事</span>
          <b>{data.matchName}</b>
        </div>
        <div className='screen-welcome-tricolumn-col'>
          <span>赛季</span>
          <b>{data.seasonName || '-'}</b>
        </div>
        <div className='screen-welcome-tricolumn-col'>
          <span>日期</span>
          <b>{formatDate(data.competitionStartFrom)}</b>
        </div>
      </div>
    </div>
  )
}

function MinimalTemplate({ data }: { data: ScreenVisual }) {
  return (
    <div className='screen-welcome screen-welcome--minimal'>
      <div className='screen-welcome-minimal-name'>{data.matchName}</div>
      <div className='screen-welcome-minimal-rule' />
    </div>
  )
}

function BannerTemplate({ data }: { data: ScreenVisual }) {
  return (
    <div className='screen-welcome screen-welcome--banner'>
      <div className='screen-welcome-banner-band screen-welcome-banner-band--top'>{data.matchName}</div>
      <div className='screen-welcome-banner-art'>
        {data.visual ? <img src={data.visual} alt='' /> : null}
      </div>
      <div className='screen-welcome-banner-band screen-welcome-banner-band--bottom'>
        {data.seasonName} · {formatDate(data.competitionStartFrom)}
      </div>
    </div>
  )
}

function DiagonalTemplate({ data }: { data: ScreenVisual }) {
  return (
    <div className='screen-welcome screen-welcome--diagonal'>
      <div className='screen-welcome-diagonal-art'>
        {data.visual ? <img src={data.visual} alt='' /> : null}
      </div>
      <div className='screen-welcome-diagonal-text'>
        <div className='screen-welcome-diagonal-season'>{data.seasonName}</div>
        <div className='screen-welcome-diagonal-name'>{data.matchName}</div>
        <div className='screen-welcome-diagonal-date'>{formatDate(data.competitionStartFrom)}</div>
      </div>
    </div>
  )
}
