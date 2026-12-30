import { BusinessErrorcode } from '../../../shared/exception/business-error-code'
import { BusinessException } from '../../../shared/exception/business.exception'
import { TenantFactory } from '../../domain/factory/tenant.factory'
import { Tenant } from '../../domain/model/tenant.entity'
import { TenantRepo } from '../../domain/port/tenant.repo'
import { Transactional } from '@nestjs-cls/transactional'
import { HttpStatus, Inject, Injectable } from '@nestjs/common'

@Injectable()
export class TenantService {
  constructor(
    @Inject(TenantRepo) private readonly tenantRepo: TenantRepo,
    private readonly tenantFactory: TenantFactory
    // private readonly i18n: I18nService
  ) {}

  @Transactional()
  private async notNullTenant(id: string) {
    const tenant = await this.tenantRepo.getTenantById(id)
    if (!tenant) {
      throw new BusinessException({
        code: BusinessErrorcode.TENANT_NOT_FOUND,
        messageKey: 'error.TENANT_NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND
      })
    }
    return tenant
  }

  @Transactional()
  public async createTenant(name: string, phone: string | null, avatar: string | null) {
    const newTenant = await this.tenantFactory.createTenant(name, phone, avatar)
    await this.tenantRepo.save(newTenant)
  }

  @Transactional()
  public async getTenantById(tenantId: string): Promise<Tenant> {
    const tenant = await this.notNullTenant(tenantId)
    return tenant
  }

  @Transactional()
  public async changeName(tenantId: string, name: string) {
    const tenant = await this.notNullTenant(tenantId)
    tenant.setName(name)
    await this.tenantRepo.save(tenant)
  }

  @Transactional()
  public async changePhone(tenantId: string, phone: string) {
    const tenant = await this.notNullTenant(tenantId)
    tenant.setPhone(phone)
    await this.tenantRepo.save(tenant)
  }

  @Transactional()
  public async changeAvatar(tenantId: string, avatar: string) {
    const tenant = await this.notNullTenant(tenantId)
    tenant.setAvatar(avatar)
    await this.tenantRepo.save(tenant)
  }
}
