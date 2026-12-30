import { FlagFilled, TrophyFilled } from '@ant-design/icons'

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
      }
    ]
  }
}
