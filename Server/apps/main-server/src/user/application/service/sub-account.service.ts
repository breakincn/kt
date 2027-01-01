import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { NormalPassportFactory } from '../../domain/factory/normal-passport.factory'
import { UserFactory } from '../../domain/factory/user.factory'
import { NormalPassportRepo } from '../../domain/port/normal-passport.repo'
import { SubAccountListItem, SubAccountRepo, SubAccountStatus } from '../../domain/port/sub-account.repo'
import { UserRepo } from '../../domain/port/user.repo'
import { LoginService } from '../../domain/service/login.service'
import { SubRoleTypeEnum } from '../../types/sub-role-type.enum'
import { PermissionService } from './permission.service'
import { Transactional } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class SubAccountService {
  constructor(
    @Inject(UserRepo) private readonly userRepo: UserRepo,
    @Inject(NormalPassportRepo) private readonly normalPassportRepo: NormalPassportRepo,
    @Inject(SubAccountRepo) private readonly subAccountRepo: SubAccountRepo,
    private readonly userFactory: UserFactory,
    private readonly normalPassportFactory: NormalPassportFactory,
    private readonly loginService: LoginService,
    private readonly permissionService: PermissionService
  ) {}

  async list(tenantId: string): Promise<SubAccountListItem[]> {
    return await this.subAccountRepo.listByTenantId(tenantId)
  }

  @Transactional()
  async create(props: {
    tenantId: string
    createdByUserId: string
    username: string
    password: string
    nickname: string
    subRole: SubRoleTypeEnum
  }): Promise<string> {
    const newUser = await this.userFactory.createTenantSubAccount({
      nickname: props.nickname,
      tenantId: props.tenantId
    })
    await this.userRepo.save(newUser)
    const normalPassport = await this.normalPassportFactory.create({
      username: props.username,
      email: null,
      phone: null,
      password: props.password,
      userId: newUser.id.value
    })
    await this.normalPassportRepo.save(normalPassport)
    await this.subAccountRepo.save({
      userId: newUser.id.value,
      tenantId: props.tenantId,
      subRole: props.subRole,
      status: 'active',
      createdByUserId: props.createdByUserId
    })
    return newUser.id.value
  }

  @Transactional()
  async changeSubRole(tenantId: string, userId: string, subRole: SubRoleTypeEnum): Promise<void> {
    await this.assertSubAccountOfTenant(tenantId, userId)
    await this.subAccountRepo.setSubRole(userId, subRole)
    await this.permissionService.invalidate(userId)
  }

  @Transactional()
  async changeStatus(tenantId: string, userId: string, status: SubAccountStatus): Promise<void> {
    await this.assertSubAccountOfTenant(tenantId, userId)
    await this.subAccountRepo.setStatus(userId, status)
    await this.permissionService.invalidate(userId)
  }

  @Transactional()
  async resetPassword(tenantId: string, userId: string, newPassword: string): Promise<void> {
    await this.assertSubAccountOfTenant(tenantId, userId)
    await this.loginService.resetPassword(userId, newPassword)
    await this.permissionService.invalidate(userId)
  }

  private async assertSubAccountOfTenant(tenantId: string, userId: string) {
    const subAccount = await this.subAccountRepo.getByUserId(userId)
    if (!subAccount || subAccount.tenantId !== tenantId) {
      throw new NoPermissionToAccessResourceException()
    }
    const user = await this.userRepo.getUserById(userId)
    if (!user || user.isTenantOwner) {
      throw new NoPermissionToAccessResourceException()
    }
    return subAccount
  }
}
