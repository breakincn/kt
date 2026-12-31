import { LogoutOutlined } from '@ant-design/icons'
import { DefaultFooter, ProLayout, ProSettings } from '@ant-design/pro-components'
import { Dropdown, message } from 'antd'
import { useContext, useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import bgLayer1 from '../../assets/background-layer-1.png'
import bgLayer2 from '../../assets/background-layer-2.png'
import bgLayer3 from '../../assets/background-layer-3.png'
import ktjwLogo from '../../assets/ktjw-logo.png'
import defaultAvatar from '../../assets/default-avatar.jpeg'
import { ThemeToggle } from '../../components/theme-toggle'
import { UserContext } from '../../hooks/user-provider/user-provider'
import { useThemeMode } from '../../theme/theme-provider'
import { ROLE_LABELS } from '../../utils/format'
import defaultProps from './defaultProps'
import './root.css'

// 背景装饰图是浅色插画，仅在浅色模式下展示，避免深色模式下出现亮块
const BG_LAYOUT_IMAGES = [
  {
    src: bgLayer1,
    left: 85,
    bottom: 100,
    height: '303px'
  },
  {
    src: bgLayer2,
    bottom: -68,
    right: -45,
    height: '303px'
  },
  {
    src: bgLayer3,
    bottom: 0,
    left: 0,
    width: '331px'
  }
]

export const Root = () => {
  const [messageApi, contextHolder] = message.useMessage()
  const { mode } = useThemeMode()
  // 深色模式下 ProLayout 同步切到暗色算法（头部、侧栏、菜单跟随 antd 暗色 token）
  const isDark = mode === 'dark'

  const settings: ProSettings | undefined = {
    fixSiderbar: true,
    splitMenus: false,
    layout: 'mix',
    fixedHeader: true,
    contentWidth: 'Fixed',
    title: '开跳街舞赛事系统'
  }

  const location = useLocation()
  const [pathname, setPathname] = useState(location.pathname)

  const { user, dispatch } = useContext(UserContext)
  const navigate = useNavigate()

  useEffect(() => {
    setPathname(location.pathname)
  }, [location])

  return (
    <>
      {contextHolder}
      <div>
        <ProLayout
          {...defaultProps}
          {...settings}
          navTheme={isDark ? 'realDark' : 'light'}
          siderWidth={260}
          siderMenuType='group'
          logo={ktjwLogo}
          style={{ height: '100vh', minHeight: '800px' }}
          actionsRender={() => [<ThemeToggle key='theme-toggle' />]}
          avatarProps={{
            src: defaultAvatar,
            title: user?.account || ROLE_LABELS[user?.role || ''] || '管理员',
            render: (_, dom) => {
              return (
                <Dropdown
                  menu={{
                    items: [
                      {
                        key: 'logout',
                        label: '退出登录',
                        icon: <LogoutOutlined />,
                        onClick: () => {
                          messageApi.success('正在退出系统', 1.5).then(() => {
                            dispatch({ type: 'logout', payload: null })
                            navigate('/login')
                          })
                        }
                      }
                    ]
                  }}
                >
                  {dom}
                </Dropdown>
              )
            }
          }}
          bgLayoutImgList={isDark ? [] : BG_LAYOUT_IMAGES}
          location={{ pathname }}
          menu={{ collapsedShowGroupTitle: true }}
          menuItemRender={(item, dom) => (
            <div
              onClick={() => {
                const target = item.path || '/seasons'
                setPathname(target)
                navigate(target)
              }}
            >
              {dom}
            </div>
          )}
          menuFooterRender={(props) => {
            if (props?.collapsed) return undefined
            return (
              <DefaultFooter
                className='footer'
                copyright='开跳街舞赛事系统 · 管理后台'
                links={[]}
              />
            )
          }}
        >
          <Outlet />
        </ProLayout>
      </div>
    </>
  )
}
