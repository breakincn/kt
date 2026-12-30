export class ValueObject {
  public equals(valueObject?: ValueObject): boolean {
    if (valueObject === null || valueObject === undefined) {
      return false
    }
    if (!(valueObject instanceof ValueObject)) {
      return false
    }
    return JSON.stringify(this) === JSON.stringify(valueObject)
  }

  public stringify(): string {
    return JSON.stringify(this)
  }
}
