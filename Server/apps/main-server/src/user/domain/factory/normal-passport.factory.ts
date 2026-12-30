import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Phone } from '../../../shared/ddd/value-objects/phone.vo'
import { Email } from '../model/email.vo'
import { NormalPassport } from '../model/normal-passport.entity'
import { HashedPassword } from '../model/password-hash.vo'
import { Username } from '../model/username.vo'
import { NormalPassportRepo } from '../port/normal-passport.repo'
import { Inject, Injectable } from '@nestjs/common'

class NormalPassportBuilder extends Factory<NormalPassport> {
  constructor(entity: NormalPassport, validators: BusinessValidator[] = []) {
    super(entity, validators)
  }
}

@Injectable()
export class NormalPassportFactory {
  static create(props: {
    username: string
    email: string | null
    phone: string | null
    password: string
    userId: string
  }): NormalPassport {
    const newNormalPassport = new NormalPassport({
      username: new Username(props.username),
      email: props.email ? new Email(props.email) : null,
      phone: props.phone ? new Phone(props.phone) : null,
      passwordHashed: new HashedPassword(props.password),
      userId: new ID(props.userId)
    })
    return newNormalPassport
  }

  constructor(@Inject(NormalPassportRepo) private readonly normalPassportRepo: NormalPassportRepo) {}

  public async create(props: {
    username: string
    email: string | null
    phone: string | null
    password: string
    userId: string
  }) {
    const newNormalPassport = NormalPassportFactory.create({
      username: props.username,
      email: props.email,
      phone: props.phone,
      password: HashedPassword.fromPlainPassword(props.password).hashedPasswordStr,
      userId: props.userId
    })
    const validators = [new checkNormalPassportUnique(this.normalPassportRepo, newNormalPassport)]
    return new NormalPassportBuilder(newNormalPassport, validators).build()
  }
}

class checkNormalPassportUnique implements BusinessValidator {
  constructor(
    private normalPassportRepo: NormalPassportRepo,
    private passport: NormalPassport
  ) {}

  async validate() {
    const isAllUniqueExceptMe = await this.normalPassportRepo.isPassportUnique(this.passport, {
      exceptIds: [this.passport.userId.value]
    })
    if (!isAllUniqueExceptMe) {
      throw new Error('Username or email or phone already exists')
    }
  }
}
