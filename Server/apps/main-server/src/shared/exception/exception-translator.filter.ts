import { BusinessErrorcode } from './business-error-code'
import { BusinessException, BusinessLogicError } from './business.exception'
import { ArgumentsHost, Catch, HttpException, HttpStatus, Logger } from '@nestjs/common'
import { BaseExceptionFilter } from '@nestjs/core'
import { I18nContext } from 'nestjs-i18n'

@Catch()
export class ExceptionTranslatorFilter extends BaseExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const i18n = I18nContext.current(host)!
    const response = host.switchToHttp().getResponse<any>()
    const logger = new Logger(ExceptionTranslatorFilter.name)
    if (exception instanceof BusinessException) {
      const errorJSON = {
        businessCode: exception.code,
        message: [
          i18n.t(exception.messageKey, {
            lang: I18nContext.current()?.lang
          })
        ],
        statusCode: exception.statusCode
      }
      logger.error(JSON.stringify(errorJSON), exception.stack)
      response.status(exception.statusCode).json(errorJSON)
    } else if (exception instanceof HttpException) {
      const status = exception.getStatus()
      const body = exception.getResponse()
      const rawMessage = typeof body === 'string' ? body : (body as { message?: string | string[] }).message
      const message = Array.isArray(rawMessage) ? rawMessage : [rawMessage || exception.message]
      const errorJSON = {
        businessCode: BusinessErrorcode.BUSINESS_LOGIC_ERROR,
        message,
        statusCode: status
      }
      logger.debug(JSON.stringify(errorJSON))
      response.status(status).json(errorJSON)
    } else if (exception instanceof BusinessLogicError) {
      const errorJSON = {
        businessCode: BusinessErrorcode.BUSINESS_LOGIC_ERROR,
        message: [
          i18n.t(exception.messageKey, {
            lang: I18nContext.current()?.lang
          })
        ],
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR
      }
      logger.debug(JSON.stringify(errorJSON), exception.stack)
      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(errorJSON)
    } else {
      if ((exception as any).response) {
        const message = (exception as any).response.message
        const errorJSON = {
          businessCode: BusinessErrorcode.BUSINESS_LOGIC_ERROR,
          message,
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR
        }
        response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(errorJSON)
      } else {
        const message = (exception as Error).message
        const errorJSON = {
          businessCode: BusinessErrorcode.BUSINESS_LOGIC_ERROR,
          message: [message],
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR
        }
        logger.error(JSON.stringify(errorJSON), (exception as any).stack)
        response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(errorJSON)
        // super.catch(exception, host)
      }
    }
  }
}
