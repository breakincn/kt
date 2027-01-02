import { IsPublicApi } from '../../../user/infrastructure/decorators/is-public-api.decorator'
import { ScreenService } from '../../application/service/screen.service'
import { Controller, Get, Query } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

// 公开接口：@IsPublicApi() 会让 AuthGuard 提前返回，req.session 不保证存在，
// 因此这个 controller 刻意不叠加任何角色/权限装饰器
@ApiTags('screen')
@Controller({ version: '1' })
export class ScreenController {
  constructor(private readonly screenService: ScreenService) {}

  @ApiOperation({ summary: '大屏读取当前显示状态' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404 })
  @IsPublicApi()
  @Get('/screens/state')
  public async getState(@Query('matchId') matchId: string, @Query('code') code: string) {
    return this.screenService.getState(matchId, code)
  }

  @ApiOperation({ summary: '大屏读取当前显示内容' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404 })
  @IsPublicApi()
  @Get('/screens/content')
  public async getContent(@Query('matchId') matchId: string, @Query('code') code: string) {
    return this.screenService.getContent(matchId, code)
  }
}
