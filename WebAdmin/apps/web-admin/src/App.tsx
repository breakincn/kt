import { App as AntdApp, ConfigProvider, theme } from 'antd'
import type { ThemeConfig } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { useContext } from 'react'
import { Navigate, RouterProvider, createHashRouter } from 'react-router-dom'
import { UserContext, UserProvider } from './hooks/user-provider/user-provider'
import { ActivitiesPage } from './pages/activities/activities'
import { ApplicationsPage } from './pages/applications/applications'
import { ArenaSchemasPage } from './pages/arena-schemas/arena-schemas'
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
import { SeasonsPage } from './pages/seasons/seasons'
import { ThemeProvider, useThemeMode } from './theme/theme-provider'

// 用 hash 路由，静态托管在任意子路径下都能正常跳转
const router = createHashRouter([
  {
    path: '/login',
    element: <Login />
  },
  {
    path: '/',
    element: <AuthRequired />,
    children: [
      {
        index: true,
        element: <Navigate to='/seasons' replace />
      },
      {
        path: 'seasons',
        element: <SeasonsPage />
      },
      {
        path: 'matches',
        element: <MatchesPage />
      },
      {
        path: 'events',
        element: <EventsPage />
      },
      {
        path: 'officials',
        element: <OfficialsPage />
      },
      {
        path: 'moments',
        element: <MomentsPage />
      },
      {
        path: 'activities',
        element: <ActivitiesPage />
      },
      {
        path: 'applications',
        element: <ApplicationsPage />
      },
      {
        path: 'formats',
        element: <FormatsPage />
      },
      {
        path: 'schedules',
        element: <SchedulesPage />
      },
      {
        path: 'arena-schemas',
        element: <ArenaSchemasPage />
      },
      {
        path: 'boards',
        element: <BoardsPage />
      },
      {
        path: 'grade-schemas',
        element: <GradeSchemasPage />
      },
      {
        path: '*',
        element: <Navigate to='/seasons' replace />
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
  const { user } = useContext(UserContext)
  if (!user) {
    return <Navigate to='/login' replace />
  }
  return <Root />
}

export default App
