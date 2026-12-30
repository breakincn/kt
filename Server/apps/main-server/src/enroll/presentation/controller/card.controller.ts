import { QueryService } from '../../../query/query.service'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { CardService } from '../../application/service/card.service'
import { ModifyCardBodyDTO } from '../dto/modify-card.body.dto'
import { Body, Controller, Get, Post, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class CardController {
  constructor(
    private readonly queryService: QueryService,
    private readonly cardService: CardService
  ) {}

  @ApiTags('player')
  @ApiOperation({ summary: '获取我的报名卡信息' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Get('/card')
  public async getMyCard(@Request() req: ExpressRequest) {
    const userId = req.session.userId!
    let card: any = await this.queryService.getCardOfUser(userId)
    if (card === undefined) {
      card = await this.cardService.modify(userId, {
        name: null,
        phone: null,
        idCard: null,
        idCardPhoto: null,
        insurance: null,
        emergency: null
      })
      card = await this.queryService.getCardOfUser(userId)
    }

    return card
  }

  @ApiTags('player')
  @ApiOperation({ summary: '修改我的报名卡信息' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Post('/card')
  public async modifyMyCard(@Body() body: ModifyCardBodyDTO, @Request() req: ExpressRequest) {
    const userId = req.session.userId!
    await this.cardService.modify(userId, body)
  }
}
