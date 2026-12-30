import { Injectable, Logger, NestMiddleware } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Request, Response } from 'express'
import _ from 'lodash'
import { ClsService } from 'nestjs-cls'

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  constructor(
    private readonly cls: ClsService,
    private configService: ConfigService
  ) {}

  use(req: Request, _: Response, next: () => void): void {
    if (this.configService.get('log.level') === 'verbose' || this.configService.get('log.level') === 'debug') {
      const logger = new Logger(`${this.cls.getId()} REQ`)
      console.log()
      logger.log(this.createReqMessage(req))
    }
    next()
  }

  private createReqMessage(req: Request): string {
    const { body } = req
    const bodyMsg = _.isEmpty(body) ? '' : `, body=${JSON.stringify(body)}`
    const msg = `api request [url=${req.url}, method=${req.method}, ip=${req.ip}]` + bodyMsg
    return msg
  }
}
