import { BusinessErrorcode } from '../../exception/business-error-code'
import { BusinessException } from '../../exception/business.exception'
import ID from '../value-objects/identifier.vo'
import { BusinessValidator } from './business-validator'
import { HttpStatus } from '@nestjs/common'

export class ResourceBelongsValidator<P extends { id: ID }, S extends { tenantId: ID }>
  implements BusinessValidator
{
  constructor(
    private readonly parent: P,
    private readonly son: S
  ) {}

  async validate(): Promise<void> {
    if (!this.parent.id.equals(this.son.tenantId)) {
      throw new BusinessException({
        code: BusinessErrorcode.NO_PERMISSION_TO_ACCESS_RESOURCE,
        messageKey: 'error.NO_PERMISSION_TO_ACCESS_RESOURCE',
        statusCode: HttpStatus.FORBIDDEN
      })
    }
  }
}
