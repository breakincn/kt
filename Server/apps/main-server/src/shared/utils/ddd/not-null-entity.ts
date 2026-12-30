import { BusinessException } from '../../exception/business.exception'
import { HttpStatus } from '@nestjs/common'

export function notNullEntity<T>(entity: T | undefined): T {
  if (!entity) {
    throw new BusinessException({
      code: '00000000000',
      messageKey: 'entity not found',
      statusCode: HttpStatus.NOT_FOUND
    })
  }
  return entity
}
