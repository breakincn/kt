import { UserRoleTypeEnum } from './user-role-type.enum'

export enum PlatformType {
  MOBILE_APP = 'mobileApp',
  WEB = 'web',
  WECHAT_MINI_PROGRAM = 'wechatMiniProgram'
}

export type Session = {
  userId: string
  role: UserRoleTypeEnum
  tenantId: string | null
  platform: PlatformType
  generatedAt: number
}
