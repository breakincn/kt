import { SubRoleTypeEnum } from '../../types/sub-role-type.enum'

export type SubAccountStatus = 'active' | 'disabled'

export type SubAccountPO = {
  userId: string
  tenantId: string
  subRole: SubRoleTypeEnum
  status: SubAccountStatus
  createdByUserId: string
  createdAt: Date
  updatedAt: Date
}

export type SubAccountListItem = {
  userId: string
  username: string | null
  nickname: string | null
  isOwner: boolean
  subRole: SubRoleTypeEnum | null
  status: SubAccountStatus
  createdAt: Date
}

export interface SubAccountRepo {
  getByUserId(userId: string): Promise<SubAccountPO | undefined>
  listByTenantId(tenantId: string): Promise<SubAccountListItem[]>
  save(props: {
    userId: string
    tenantId: string
    subRole: SubRoleTypeEnum
    status: SubAccountStatus
    createdByUserId: string
  }): Promise<void>
  setSubRole(userId: string, subRole: SubRoleTypeEnum): Promise<void>
  setStatus(userId: string, status: SubAccountStatus): Promise<void>
}

export const SubAccountRepo = Symbol('SubAccountRepo')
