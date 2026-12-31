import { MoonOutlined, SunOutlined } from '@ant-design/icons'
import { Button, Tooltip } from 'antd'
import type { CSSProperties } from 'react'
import { useThemeMode } from '../theme/theme-provider'

type ThemeToggleProps = {
  className?: string
  style?: CSSProperties
}

/**
 * 浅色 / 深色模式切换按钮。
 * 当前是深色模式时显示太阳（点击切回浅色），当前是浅色模式时显示月亮（点击进入深色）。
 */
export const ThemeToggle = ({ className, style }: ThemeToggleProps) => {
  const { mode, toggleTheme } = useThemeMode()
  const isDark = mode === 'dark'
  const label = isDark ? '切换到浅色模式' : '切换到深色模式'

  return (
    <Tooltip title={label}>
      <Button
        type='text'
        shape='circle'
        className={className}
        style={style}
        icon={isDark ? <SunOutlined /> : <MoonOutlined />}
        onClick={toggleTheme}
        aria-label={label}
      />
    </Tooltip>
  )
}
