import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import { BusinessErrorcode } from '../../../shared/exception/business-error-code'
import { BusinessException } from '../../../shared/exception/business.exception'
import { TenantRepo } from '../port/tenant.repo'
import { HttpStatus } from '@nestjs/common'

export class TenantNameNoDupValidator implements BusinessValidator {
  constructor(
    private readonly name: string,
    private readonly tenantRepo: TenantRepo
  ) {}

  async validate(): Promise<void> {
    const isTenantNameExists = await this.tenantRepo.isNameDup(this.name)
    if (isTenantNameExists) {
      throw new BusinessException({
        code: BusinessErrorcode.TENANT_DUPLICATE,
        messageKey: 'error.TENANT_DUPLICATE',
        statusCode: HttpStatus.CONFLICT
      })
    }
  }
}
