import { formatDate } from '../format'
import type { ScreenVisual } from '../screen-api'

export function StandbyView({ data }: { data: ScreenVisual | null }) {
  if (!data) return <div className='screen-empty'>暂无赛事信息</div>

  return (
    <div className='screen-standby'>
      {data.seasonLogo ? <img className='screen-logo' src={data.seasonLogo} alt='' /> : null}
      <div className='screen-big'>{data.matchName}</div>
      <div className='screen-standby-wait'>
        稍后回来
        <span className='screen-standby-dots' aria-hidden='true'>
          <i />
          <i />
          <i />
        </span>
      </div>
      <div className='screen-hint'>
        {data.seasonName ? `${data.seasonName} · ` : ''}
        {formatDate(data.competitionStartFrom)}
      </div>
    </div>
  )
}
