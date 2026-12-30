import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Phone } from '../../../shared/ddd/value-objects/phone.vo'
import { Avatar } from '../model/avatar.vo'
import { TenantName } from '../model/tenant-name.vo'
import { Tenant } from '../model/tenant.entity'
import { TenantRepo } from '../port/tenant.repo'
import { TenantNameNoDupValidator } from '../validator/tenant-name-no-dup.validator'
import { Inject, Injectable } from '@nestjs/common'

class TenantBuilder extends Factory<Tenant> {
  constructor(tenant: Tenant, validators: BusinessValidator[] = []) {
    super(tenant, validators)
  }
}

@Injectable()
export class TenantFactory {
  constructor(@Inject(TenantRepo) private readonly tenantRepo: TenantRepo) {}

  static create(props: {
    id: string | null
    name: string
    phone: string | null
    avatarUrlOrPath: string | null
  }) {
    const newTenant = new Tenant({
      id: props.id ? new ID(props.id) : ID.generate(),
      name: new TenantName(props.name),
      phone: props.phone ? new Phone(props.phone) : null,
      avatar: props.avatarUrlOrPath ? new Avatar(props.avatarUrlOrPath) : null
    })
    return newTenant
  }

  async createTenant(name: string, phone: string | null, avatarUrlOrPath: string | null) {
    const newTenant = TenantFactory.create({
      id: null,
      name,
      phone: phone ?? null,
      avatarUrlOrPath: avatarUrlOrPath ?? null
    })
    const validators = [new TenantNameNoDupValidator(name, this.tenantRepo)]
    return await new TenantBuilder(newTenant, validators).build()
  }
}
