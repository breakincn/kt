import {
  AppstoreOutlined,
  CalendarOutlined,
  FlagFilled,
  FormOutlined,
  PictureOutlined,
  SolutionOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  TrophyFilled
} from '@ant-design/icons'

export default {
  route: {
    path: '/',
    routes: [
      {
        path: '/seasons',
        name: '赛季管理',
        icon: <TrophyFilled />
      },
      {
        path: '/matches',
        name: '赛事管理',
        icon: <FlagFilled />
      },
      {
        path: '/match-content',
        name: '赛事内容',
        icon: <AppstoreOutlined />,
        routes: [
          {
            path: '/events',
            name: '赛事项目'
          },
          {
            path: '/officials',
            name: '赛事官员',
            icon: <TeamOutlined />
          },
          {
            path: '/moments',
            name: '赛事瞬间',
            icon: <PictureOutlined />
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
            name: '报名活动'
          },
          {
            path: '/applications',
            name: '报名审批',
            icon: <SolutionOutlined />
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
            name: '赛制编排'
          },
          {
            path: '/schedules',
            name: '赛程编排',
            icon: <CalendarOutlined />
          },
          {
            path: '/arena-schemas',
            name: '舞台方案'
          },
          {
            path: '/boards',
            name: '屏幕管理'
          },
          {
            path: '/grade-schemas',
            name: '评分标准'
          }
        ]
      }
    ]
  }
}
