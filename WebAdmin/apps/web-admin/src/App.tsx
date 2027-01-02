import { App as AntdApp, ConfigProvider, Result, theme } from 'antd'
import type { ThemeConfig } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { useContext, useEffect, useState } from 'react'
import { Navigate, RouterProvider, createHashRouter } from 'react-router-dom'
import { api } from './apis/client'
import { usePermission } from './hooks/permission/use-permission'
import { UserContext, UserProvider } from './hooks/user-provider/user-provider'
import { AccountsPage } from './pages/accounts/accounts'
import { ActivitiesPage } from './pages/activities/activities'
import { ApplicationsPage } from './pages/applications/applications'
import { ArenaSchemasPage } from './pages/arena-schemas/arena-schemas'
import { AuditLogsPage } from './pages/audit-logs/audit-logs'
import { BoardsPage } from './pages/boards/boards'
import { EventsPage } from './pages/events/events'
import { FormatsPage } from './pages/formats/formats'
import { GradeSchemasPage } from './pages/grade-schemas/grade-schemas'
import { Login } from './pages/login/login'
import { MatchesPage } from './pages/matches/matches'
import { MomentsPage } from './pages/moments/moments'
import { OfficialsPage } from './pages/officials/officials'
import { Root } from './pages/root/root'
import { SchedulesPage } from './pages/schedules/schedules'
import { ScreenConsolePage } from './pages/screen-console/screen-console'
import { ScreenPage } from './pages/screen/screen'
import { SeasonsPage } from './pages/seasons/seasons'
import { ThemeProvider, useThemeMode } from './theme/theme-provider'

const NoAccess = () => (
  <Result status='403' title='没有可访问的页面' subTitle='请联系主账号为该账号分配子角色权限' />
)

function RouteGuard({
  code,
  ownerOnly,
  children
}: {
  code?: string
  ownerOnly?: boolean
  children: JSX.Element
}) {
  const { can, isOwner, firstAllowedPath } = usePermission()
  const allowed = ownerOnly ? isOwner : code ? can(code) : true
  if (allowed) return children
  const fallback = firstAllowedPath()
  return fallback ? <Navigate to={fallback} replace /> : <NoAccess />
}

function HomeRedirect() {
  const { firstAllowedPath } = usePermission()
  const fallback = firstAllowedPath()
  return fallback ? <Navigate to={fallback} replace /> : <NoAccess />
}

// 用 hash 路由，静态托管在任意子路径下都能正常跳转
const router = createHashRouter([
  {
    path: '/login',
    element: <Login />
  },
  {
    // 大屏展示端：公开只读，刻意放在 AuthRequired 之外，不依赖登录态
    path: '/screen',
    element: <ScreenPage />
  },
  {
    path: '/',
    element: <AuthRequired />,
    children: [
      {
        index: true,
        element: <HomeRedirect />
      },
      {
        path: 'seasons',
        element: (
          <RouteGuard code='season:read'>
            <SeasonsPage />
          </RouteGuard>
        )
      },
      {
        path: 'matches',
        element: (
          <RouteGuard code='match:read'>
            <MatchesPage />
          </RouteGuard>
        )
      },
      {
        path: 'events',
        element: (
          <RouteGuard code='event:read'>
            <EventsPage />
          </RouteGuard>
        )
      },
      {
        path: 'officials',
        element: (
          <RouteGuard code='official:read'>
            <OfficialsPage />
          </RouteGuard>
        )
      },
      {
        path: 'moments',
        element: (
          <RouteGuard code='moment:read'>
            <MomentsPage />
          </RouteGuard>
        )
      },
      {
        path: 'activities',
        element: (
          <RouteGuard code='activity:read'>
            <ActivitiesPage />
          </RouteGuard>
        )
      },
      {
        path: 'applications',
        element: (
          <RouteGuard code='application:read'>
            <ApplicationsPage />
          </RouteGuard>
        )
      },
      {
        path: 'formats',
        element: (
          <RouteGuard code='format:read'>
            <FormatsPage />
          </RouteGuard>
        )
      },
      {
        path: 'schedules',
        element: (
          <RouteGuard code='schedule:read'>
            <SchedulesPage />
          </RouteGuard>
        )
      },
      {
        path: 'arena-schemas',
        element: (
          <RouteGuard code='arena-schema:read'>
            <ArenaSchemasPage />
          </RouteGuard>
        )
      },
      {
        path: 'boards',
        element: (
          <RouteGuard code='board:read'>
            <BoardsPage />
          </RouteGuard>
        )
      },
      {
        path: 'screen-console',
        element: (
          <RouteGuard code='board:read'>
            <ScreenConsolePage />
          </RouteGuard>
        )
      },
      {
        path: 'grade-schemas',
        element: (
          <RouteGuard code='grade-schema:read'>
            <GradeSchemasPage />
          </RouteGuard>
        )
      },
      {
        path: 'accounts',
        element: (
          <RouteGuard ownerOnly>
            <AccountsPage />
          </RouteGuard>
        )
      },
      {
        path: 'audit-logs',
        element: (
          <RouteGuard ownerOnly>
            <AuditLogsPage />
          </RouteGuard>
        )
      },
      {
        path: '*',
        element: <HomeRedirect />
      }
    ]
  }
])

// 放在组件外保持引用稳定，切换主题时只换这一份配置
const LIGHT_THEME: ThemeConfig = { algorithm: theme.defaultAlgorithm }
const DARK_THEME: ThemeConfig = { algorithm: theme.darkAlgorithm }

function App() {
  return (
    <ThemeProvider>
      <ThemedApp />
    </ThemeProvider>
  )
}

function ThemedApp() {
  const { mode } = useThemeMode()
  return (
    <ConfigProvider locale={zhCN} theme={mode === 'dark' ? DARK_THEME : LIGHT_THEME}>
      {/* AntdApp 提供带主题上下文的 message / modal，静态方法才能跟随深浅色 */}
      <AntdApp>
        <UserProvider>
          <RouterProvider router={router} />
        </UserProvider>
      </AntdApp>
    </ConfigProvider>
  )
}

function AuthRequired() {
  const { user, dispatch } = useContext(UserContext)
  // 旧版本登录态没有权限字段，需要用 /account 补齐后才能渲染菜单
  const [ready, setReady] = useState(() => Array.isArray(user?.permissions))

  useEffect(() => {
    if (!user || Array.isArray(user.permissions)) {
      return
    }
    let cancelled = false
    api
      .getAccount()
      .then((info) => {
        if (cancelled) return
        dispatch({
          type: 'login',
          payload: {
            ...user,
            // 后端返回的权限字段必须归一成数组，否则这个 effect 会一直重试 /account
            isOwner: info.isOwner === true,
            subRole: info.subRole ?? null,
            permissions: Array.isArray(info.permissions) ? info.permissions : []
          }
        })
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [user, dispatch])

  if (!user) {
    return <Navigate to='/login' replace />
  }
  if (!ready) {
    return null
  }
  return <Root />
}

export default App
