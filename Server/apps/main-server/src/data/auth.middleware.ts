import { Injectable, NestMiddleware } from '@nestjs/common'
import { NextFunction, Request, Response } from 'express'

@Injectable()
export class BullBoardAuthMiddleware implements NestMiddleware {
  private readonly enabled = !!(process.env.BULL_BOARD_USERNAME && process.env.BULL_BOARD_PASSWORD)
  private readonly encodedCreds = Buffer.from(
    `${process.env.BULL_BOARD_USERNAME || ''}:${process.env.BULL_BOARD_PASSWORD || ''}`
  ).toString('base64')

  use(req: Request, res: Response, next: NextFunction) {
    const reqCreds = req.get('authorization')?.split('Basic ')?.[1] ?? null

    if (!this.enabled || !reqCreds || reqCreds !== this.encodedCreds) {
      res.setHeader('WWW-Authenticate', 'Basic realm="Your realm", charset="UTF-8"')
      res.sendStatus(401)
    } else {
      next()
    }
  }
}
