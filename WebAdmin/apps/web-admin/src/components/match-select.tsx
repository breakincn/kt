import { Select } from 'antd'
import type { SelectProps } from 'antd'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../apis/client'
import type { Match } from '../apis/client'
import { errorText, resolveMatchStatus } from '../utils/format'

const PAGE_SIZE = 50

type MatchSelectProps = {
  value?: string
  onChange?: (matchId: string | undefined, match: Match | undefined) => void
  placeholder?: string
  allowClear?: boolean
  disabled?: boolean
  style?: React.CSSProperties
  /** 额外渲染在选项右侧的说明 */
  suffixLabel?: (match: Match) => string
}

/**
 * 赛事下拉选择器。很多页面（项目、官员、瞬间、报名、赛程）都是「先选赛事再操作」，
 * 这里统一拉取与展示，避免每个页面各写一份。
 */
export const MatchSelect = ({
  value,
  onChange,
  placeholder = '请选择赛事',
  allowClear = false,
  disabled = false,
  style,
  suffixLabel
}: MatchSelectProps) => {
  const [matches, setMatches] = useState<Match[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.getMatches({ perPage: PAGE_SIZE, currentPage: 1 })
      setMatches(res?.data || [])
      setTotal(res?.pagination?.total ?? 0)
    } catch (err) {
      setError(errorText(err, '加载赛事失败'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // 记住的赛事可能已被删除或不属于当前租户：确认列表里没有它时清掉，避免各页面带着失效 ID 请求报错
  useEffect(() => {
    if (!value || loading || error) return
    if (total > PAGE_SIZE || matches.length === 0) return
    if (matches.some((match) => match.id === value)) return
    onChange?.(undefined, undefined)
  }, [value, loading, error, total, matches, onChange])

  const options: SelectProps['options'] = matches.map((match) => {
    const status = resolveMatchStatus(match)
    const extra = suffixLabel ? suffixLabel(match) : status === 'finished' ? '已结束' : ''
    return {
      value: match.id,
      label: match.name || '未命名赛事',
      desc: extra
    }
  })

  // 赛事列表未就绪（或未包含当前值）时不把原始 matchId 直接展示为已选值，
  // 避免初始加载阶段下拉框里出现一串编码；拿到赛事后再显示真实名称。
  const selected = matches.find((match) => match.id === value)
  const displayValue = selected ? value : undefined

  return (
    <Select
      showSearch
      optionFilterProp='label'
      value={displayValue}
      placeholder={placeholder}
      allowClear={allowClear}
      disabled={disabled}
      loading={loading}
      style={{ width: 280, ...style }}
      status={error ? 'error' : undefined}
      options={options}
      optionRender={(option) => (
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <span>{option.data.label}</span>
          {option.data.desc ? <span style={{ opacity: 0.6 }}>{option.data.desc}</span> : null}
        </div>
      )}
      onChange={(next) => onChange?.(next, matches.find((match) => match.id === next))}
      notFoundContent={error || (loading ? '加载中…' : '暂无赛事')}
    />
  )
}
