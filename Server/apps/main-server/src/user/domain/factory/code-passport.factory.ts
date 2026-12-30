import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { nanoIdGenerator } from '../../../shared/utils/nanoId/nano-generator'
import { CodePassport } from '../model/code-passport.entity'
import { CodePassportRepo } from '../port/code-passport.repo'
import { Inject, Injectable } from '@nestjs/common'

class CodePassportBuilder extends Factory<CodePassport> {
  constructor(entity: CodePassport, validators: BusinessValidator[] = []) {
    super(entity, validators)
  }
}

@Injectable()
export class CodePassportFactory {
  static create(props: { code: string; userId: string }) {
    const newCodePassport = new CodePassport({
      code: props.code,
      userId: new ID(props.userId)
    })
    return newCodePassport
  }

  constructor(@Inject(CodePassportRepo) private readonly codePassportRepo: CodePassportRepo) {}

  async create(userId: string) {
    const code = await new UniqueCodeGenerator(this.codePassportRepo).gen()
    const newCodePassport = CodePassportFactory.create({ code, userId })
    return new CodePassportBuilder(newCodePassport).build()
  }
}

class UniqueCodeGenerator {
  constructor(private codePassRepo: CodePassportRepo) {}

  async gen(): Promise<string> {
    const code = nanoIdGenerator(8)
    const isCodeUnique = await this.codePassRepo.isCodeUnique(code)
    if (isCodeUnique) {
      return code
    } else {
      return await this.gen()
    }
  }
}
