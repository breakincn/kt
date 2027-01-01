import { SetMetadata } from '@nestjs/common'

export const TENANT_OWNER_KEY = 'tenantOwner'
export const RequireTenantOwner = () => SetMetadata(TENANT_OWNER_KEY, true)
