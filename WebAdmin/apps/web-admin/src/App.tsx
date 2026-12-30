import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { useContext } from 'react'
import { Navigate, RouterProvider, createHashRouter } from 'react-router-dom'
import { UserContext, UserProvider } from './hooks/user-provider/user-provider'
import { Login } from './pages/login/login'
import { MatchesPage } from './pages/matches/matches'
import { Root } from './pages/root/root'
import { SeasonsPage } from './pages/seasons/seasons'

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
        path: '*',
        element: <Navigate to='/seasons' replace />
      }
    ]
  }
])

function App() {
  return (
    <ConfigProvider locale={zhCN}>
      <UserProvider>
        <RouterProvider router={router} />
      </UserProvider>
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
