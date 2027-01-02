import {
  ApartmentOutlined,
  AppstoreOutlined,
  AuditOutlined,
  CalendarOutlined,
  DesktopOutlined,
  FileSearchOutlined,
  FlagFilled,
  FormOutlined,
  FundProjectionScreenOutlined,
  LayoutOutlined,
  PictureOutlined,
  ProjectOutlined,
  SafetyCertificateOutlined,
  ScheduleOutlined,
  StarOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  TrophyFilled,
  UserSwitchOutlined
} from '@ant-design/icons'

export type MenuRoute = {
  path: string
  name: string
  icon?: JSX.Element
  /** 需要的权限码；缺省表示只要登录即可 */
  access?: string
  /** 仅主账号可见 */
  ownerOnly?: boolean
  routes?: MenuRoute[]
}

const menuRoutes: MenuRoute[] = [
  {
    path: '/seasons',
    name: '赛季管理',
    icon: <TrophyFilled />,
    access: 'season:read'
  },
  {
    path: '/matches',
    name: '赛事管理',
    icon: <FlagFilled />,
    access: 'match:read'
  },
  {
    path: '/match-content',
    name: '赛事内容',
    icon: <AppstoreOutlined />,
    routes: [
      {
        path: '/events',
        name: '赛事项目',
        icon: <ProjectOutlined />,
        access: 'event:read'
      },
      {
        path: '/officials',
        name: '赛事官员',
        icon: <TeamOutlined />,
        access: 'official:read'
      },
      {
        path: '/moments',
        name: '赛事瞬间',
        icon: <PictureOutlined />,
        access: 'moment:read'
      }
    ]
  },
  {
    path: '/enroll',
    name: '报名管理',
    icon: <FormOutlined />,
    routes: [
      {
        path: '/activities',
        name: '报名活动',
        icon: <CalendarOutlined />,
        access: 'activity:read'
      },
      {
        path: '/applications',
        name: '报名审批',
        icon: <AuditOutlined />,
        access: 'application:read'
      }
    ]
  },
  {
    path: '/battle',
    name: '赛程与赛制',
    icon: <ThunderboltOutlined />,
    routes: [
      {
        path: '/formats',
        name: '赛制编排',
        icon: <ApartmentOutlined />,
        access: 'format:read'
      },
      {
        path: '/schedules',
        name: '赛程编排',
        icon: <ScheduleOutlined />,
        access: 'schedule:read'
      },
      {
        path: '/arena-schemas',
        name: '舞台方案',
        icon: <LayoutOutlined />,
        access: 'arena-schema:read'
      },
      {
        path: '/boards',
        name: '屏幕管理',
        icon: <DesktopOutlined />,
        access: 'board:read'
      },
      {
        path: '/screen-console',
        name: '投屏控制台',
        icon: <FundProjectionScreenOutlined />,
        access: 'board:read'
      },
      {
        path: '/grade-schemas',
        name: '评分标准',
        icon: <StarOutlined />,
        access: 'grade-schema:read'
      }
    ]
  },
  {
    path: '/system',
    name: '系统管理',
    icon: <SafetyCertificateOutlined />,
    ownerOnly: true,
    routes: [
      {
        path: '/accounts',
        name: '账号与权限',
        icon: <UserSwitchOutlined />,
        ownerOnly: true
      },
      {
        path: '/audit-logs',
        name: '操作日志',
        icon: <FileSearchOutlined />,
        ownerOnly: true
      }
    ]
  }
]

export default {
  route: {
    path: '/',
    routes: menuRoutes
  }
}
