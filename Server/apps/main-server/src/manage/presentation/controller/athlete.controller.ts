import { QueryService } from '../../../query/query.service'
import { RequireUserRoles } from '../../../user/infrastructure/decorators/require-roles.decorator'
import { UserRoleTypeEnum } from '../../../user/types/user-role-type.enum'
import { AthleteService } from '../../application/service/athlete.service'
import { UpdateAthleteBodyDTO } from '../dto/update-athlete.body.dto'
import { Body, Controller, Get, Patch, Request } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@Controller({ version: '1' })
export class AthleteController {
  constructor(
    private readonly athleteService: AthleteService,
    private readonly queryService: QueryService
  ) {}

  @ApiTags('player')
  @ApiOperation({ summary: '获取我的运动员信息' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Get('/athlete')
  public async getMyAthleteInfo(@Request() req: ExpressRequest) {
    const userId = req.session.userId
    const result = await this.queryService.getAthleteByUserId(userId)
    return result
  }

  @ApiTags('player')
  @ApiOperation({ summary: '（暂时）更新运动员信息-整体' })
  @ApiResponse({ status: 200 })
  @ApiBearerAuth()
  @RequireUserRoles(UserRoleTypeEnum.PLAYER)
  @Patch('/athlete')
  public async updateMyAthleteInfo(@Body() body: UpdateAthleteBodyDTO, @Request() req: ExpressRequest) {
    const userId = req.session.userId
    const athleteBody = {
      nickname: body.nickname,
      clubName: body.club,
      country: body.country,
      artPhotoUrlOrPath: body.artPhoto
    }
    return await this.athleteService.updateAthlete(userId, athleteBody)
  }
}
