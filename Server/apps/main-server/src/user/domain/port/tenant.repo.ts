import { Tenant } from '../model/tenant.entity'

export interface TenantRepo {
  save(tenant: Tenant): Promise<void>
  isNameDup(name: string): Promise<boolean>
  getTenantById(tenantId: string): Promise<Tenant | undefined>
  getTenantByName(name: string): Promise<Tenant | undefined>
}

export const TenantRepo = Symbol('TenantRepo')
