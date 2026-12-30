import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { WechatPassport } from '../model/wechat-passport.entity'
import { WechatPassportRepo } from '../port/wechat-passport.repo'
import { Inject, Injectable } from '@nestjs/common'

class WechatPassportBuilder extends Factory<WechatPassport> {
  constructor(entity: WechatPassport, validators: BusinessValidator[] = []) {
    super(entity, validators)
  }
}

@Injectable()
export class WechatPassportFactory {
  static create(props: {
    openId: string
    unionId: string | null
    sessionKey: string
    userId: string
  }) {
    const newWechatPassport = new WechatPassport({
      openId: props.openId,
      unionId: props.unionId,
      sessionKey: props.sessionKey,
      userId: new ID(props.userId)
    })
    return newWechatPassport
  }

  constructor(
    @Inject(WechatPassportRepo) private readonly wechatPassportRepo: WechatPassportRepo
  ) {}

  async create(props: {
    openId: string
    unionId: string | null
    sessionKey: string
    userId: string
  }) {
    const newWechatPassport = WechatPassportFactory.create(props)
    const validators = [new checkWechatPassportUnique(this.wechatPassportRepo, newWechatPassport)]
    return new WechatPassportBuilder(newWechatPassport, validators).build()
  }
}

class checkWechatPassportUnique implements BusinessValidator {
  constructor(
    private wechatPassportRepo: WechatPassportRepo,
    private passport: WechatPassport
  ) {}

  async validate() {
    const isAllUniqueExceptMe = await this.wechatPassportRepo.isPassportUnique(this.passport, {
      exceptIds: [this.passport.userId.value]
    })
    if (!isAllUniqueExceptMe) {
      throw new Error('Wechat passport openId is not unique')
    }
  }
}
