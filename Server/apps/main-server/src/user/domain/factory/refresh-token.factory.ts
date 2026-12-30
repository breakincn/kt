import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { PlatformType } from '../../types/payload'
import { Platform } from '../model/platform.vo'
import { RefreshToken } from '../model/refresh-token.entity'
import { Injectable } from '@nestjs/common'

class RefreshTokenBuilder extends Factory<RefreshToken> {
  constructor(entity: RefreshToken, validators: BusinessValidator[] = []) {
    super(entity, validators)
  }
}

@Injectable()
export class RefreshTokenFactory {
  constructor() {}

  static create(props: { token: string; platform: PlatformType; userId: string }) {
    const newRefreshToken = new RefreshToken({
      token: props.token,
      platform: new Platform(props.platform),
      userId: new ID(props.userId)
    })
    return newRefreshToken
  }

  async create(props: { token: string; platform: PlatformType; userId: string }) {
    const newRefreshToken = RefreshTokenFactory.create(props)
    return new RefreshTokenBuilder(newRefreshToken).build()
  }
}
