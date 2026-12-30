import { ValueObject } from '../../../../shared/ddd/value-object'
import { UploadFieldEnum } from '../../../types/upload-field.enum'

export class UploadField extends ValueObject {
  private _fieldName: UploadFieldEnum
  constructor(name: string) {
    switch (name) {
      case UploadFieldEnum.ID_CARD:
        super()
        this._fieldName = UploadFieldEnum.ID_CARD
        break
      case UploadFieldEnum.INSURANCE:
        super()
        this._fieldName = UploadFieldEnum.INSURANCE
        break
      default:
        throw new Error('UploadFile 枚举值错误')
    }
  }

  get fieldName(): UploadFieldEnum {
    return this._fieldName
  }
}
