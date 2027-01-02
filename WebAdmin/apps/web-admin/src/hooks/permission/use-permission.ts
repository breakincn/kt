import { useContext } from 'react'
import { UserContext } from '../user-provider/user-provider'

/** 菜单与路由的权限码，顺序即「无权限时跳转到第一个有权限页面」的顺序 */
const ROUTE_PERMISSIONS: { path: string; code: string }[] = [
  { path: '/seasons', code: 'season:read' },
  { path: '/matches', code: 'match:read' },
  { path: '/events', code: 'event:read' },
  { path: '/officials', code: 'official:read' },
  { path: '/moments', code: 'moment:read' },
  { path: '/activities', code: 'activity:read' },
  { path: '/applications', code: 'application:read' },
  { path: '/formats', code: 'format:read' },
  { path: '/schedules', code: 'schedule:read' },
  { path: '/arena-schemas', code: 'arena-schema:read' },
  { path: '/boards', code: 'board:read' },
  { path: '/screen-console', code: 'board:read' },
  { path: '/grade-schemas', code: 'grade-schema:read' }
]

export function usePermission() {
  const { user } = useContext(UserContext)
  const permissions = user?.permissions ?? []
  const isOwner = user?.isOwner === true

  const can = (code: string) => isOwner || permissions.includes(code)
  const canAny = (codes: string[]) => isOwner || codes.some((code) => permissions.includes(code))

  const firstAllowedPath = () => {
    const allowed = ROUTE_PERMISSIONS.find((route) => can(route.code))
    return allowed?.path ?? null
  }

  return { isOwner, permissions, can, canAny, firstAllowedPath }
}
