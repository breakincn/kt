import { BusinessValidator } from '../validator/business-validator'

export abstract class Factory<T> {
  public constructor(
    private readonly entity: T,
    private readonly businessValidators: BusinessValidator[] = []
  ) {}

  public async build() {
    await this.doValidate()
    return this.entity
  }

  private async doValidate() {
    for (const validator of this.businessValidators) {
      await validator.validate()
    }
  }
}
