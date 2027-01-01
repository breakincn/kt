import { SubAccountRepo, SubAccountStatus } from '../../domain/port/sub-account.repo'
import { UserRepo } from '../../domain/port/user.repo'
import { ALL_PERMISSION_CODES, PermissionCode } from '../../types/permission-code.enum'
import { SUB_ROLE_PERMISSIONS } from '../../types/sub-role-permission.map'
import { SubRoleTypeEnum } from '../../types/sub-role-type.enum'
import { CACHE_MANAGER } from '@nestjs/cache-manager'
import { Inject, Injectable } from '@nestjs/common'
import { Cache } from 'cache-manager'

export type ResolvedPermission = {
  isOwner: boolean
  subRole: SubRoleTypeEnum | null
  status: SubAccountStatus | null
  permissions: PermissionCode[]
}

const PERMISSION_CACHE_TTL = 1000 * 60

@Injectable()
export class PermissionService {
  constructor(
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @Inject(UserRepo) private readonly userRepo: UserRepo,
    @Inject(SubAccountRepo) private readonly subAccountRepo: SubAccountRepo
  ) {}

  async resolve(userId: string): Promise<ResolvedPermission> {
    const cached = await this.cacheManager.get<ResolvedPermission>(this.cacheKey(userId))
    if (cached) {
      return cached
    }
    const resolved = await this.load(userId)
    await this.cacheManager.set(this.cacheKey(userId), resolved, PERMISSION_CACHE_TTL)
    return resolved
  }

  async invalidate(userId: string): Promise<void> {
    await this.cacheManager.del(this.cacheKey(userId))
  }

  private cacheKey(userId: string) {
    return `perms:${userId}`
  }

  private async load(userId: string): Promise<ResolvedPermission> {
    const denied: ResolvedPermission = { isOwner: false, subRole: null, status: null, permissions: [] }
    const user = await this.userRepo.getUserById(userId)
    if (!user) {
      return denied
    }
    if (user.isTenantOwner) {
      return { isOwner: true, subRole: null, status: null, permissions: ALL_PERMISSION_CODES }
    }
    const subAccount = await this.subAccountRepo.getByUserId(userId)
    if (!subAccount) {
      return denied
    }
    return {
      isOwner: false,
      subRole: subAccount.subRole,
      status: subAccount.status,
      permissions: SUB_ROLE_PERMISSIONS[subAccount.subRole] ?? []
    }
  }
}
