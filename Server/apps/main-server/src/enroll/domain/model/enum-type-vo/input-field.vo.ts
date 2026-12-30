import { ValueObject } from '../../../../shared/ddd/value-object'
import { InputFieldEnum } from '../../../types/input-field.enum'

export class InputField extends ValueObject {
  private _fieldName: InputFieldEnum
  constructor(name: string) {
    switch (name) {
      case InputFieldEnum.REAL_NAME:
        super()
        this._fieldName = InputFieldEnum.REAL_NAME
        break
      case InputFieldEnum.PHONE:
        super()
        this._fieldName = InputFieldEnum.PHONE
        break
      case InputFieldEnum.ID_CARD_NUMBER:
        super()
        this._fieldName = InputFieldEnum.ID_CARD_NUMBER
        break
      case InputFieldEnum.EMERGENCY:
        super()
        this._fieldName = InputFieldEnum.EMERGENCY
        break
      default:
        throw new Error('UploadFile 枚举值错误')
    }
  }

  get fieldName(): InputFieldEnum {
    return this._fieldName
  }
}
