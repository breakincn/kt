import { ReactNode } from 'react'
import { usePermission } from './use-permission'

/** 权限不足时不渲染；业务状态导致的不可用仍由各页面自己 disabled 处理 */
export const PermissionGate = ({
  code,
  ownerOnly,
  children
}: {
  code?: string | string[]
  ownerOnly?: boolean
  children: ReactNode
}) => {
  const { isOwner, can, canAny } = usePermission()
  if (ownerOnly && !isOwner) return null
  if (code) {
    const allowed = Array.isArray(code) ? canAny(code) : can(code)
    if (!allowed) return null
  }
  return <>{children}</>
}
