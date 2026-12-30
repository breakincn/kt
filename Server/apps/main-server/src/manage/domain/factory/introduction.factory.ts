import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { IntroductionTypeEnum } from '../../types/introduction-type.enum'
import { IntroductionType } from '../model/enum-type-vo/introduction-type.vo'
import { Introduction } from '../model/introduction.entity'
import { Injectable } from '@nestjs/common'

class IntroductionBuilder extends Factory<Introduction> {
  constructor(introduction: Introduction, validators: BusinessValidator[] = []) {
    super(introduction, validators)
  }
}

@Injectable()
export class IntroductionFactory {
  constructor() {}

  static create(props: { content: string; type: IntroductionTypeEnum; ownerId: string }) {
    const newIntroduction = new Introduction(
      props.content,
      new IntroductionType(props.type),
      new ID(props.ownerId)
    )
    return newIntroduction
  }

  public create(props: { content: string; type: IntroductionTypeEnum; ownerId: string }) {
    const newIntroduction = IntroductionFactory.create(props)
    return new IntroductionBuilder(newIntroduction).build()
  }
}
