import { HttpStatus } from '@nestjs/common'

export class BusinessException extends Error {
  public code: string
  public messageKey: string
  public statusCode: HttpStatus

  constructor(props: { code: string; messageKey: string; statusCode: HttpStatus }) {
    super()
    this.code = props.code
    this.messageKey = props.messageKey
    this.statusCode = props.statusCode
  }
}

export class BusinessLogicError extends Error {
  public messageKey: string

  constructor(messageKey: string) {
    super()
    this.messageKey = messageKey
  }
}
