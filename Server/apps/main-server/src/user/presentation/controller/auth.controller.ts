import { SocketPushGateway } from '../../../socket/events/socket-push.gateway'
import { AuthService } from '../../application/service/auth.service'
import { AllowAnyAuthenticated } from '../../infrastructure/decorators/allow-any-authenticated.decorator'
import { IsPublicApi } from '../../infrastructure/decorators/is-public-api.decorator'
import { PlatformType } from '../../types/payload'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { ChangePasswordBodyDTO } from '../dto/change-password.body.dto'
import { ChangeUsernameBodyDTO } from '../dto/change-username.body.dto'
import { RefreshAccessTokenBodyDTO } from '../dto/refresh-access-token.body.dto'
import { SignInWithCodeBodyDTO } from '../dto/sign-in-with-code.body.dto'
import { SignInBodyDTO } from '../dto/sign-in.body.dto'
import { WechatQuicklySignInBodyDTO } from '../dto/wechat-quickly-sign-in.body.dto'
import { WechatSignInBodyDTO } from '../dto/wechat-sign-in.body.dto'
import { WechatSignUpBodyDTO } from '../dto/wechat-sign-up.body.dto'
import { Body, Controller, Delete, Get, Patch, Post, Request, VERSION_NEUTRAL } from '@nestjs/common'
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Request as ExpressRequest } from 'express'

@ApiTags('Sign In/Out & Sign Up')
@Controller({ version: VERSION_NEUTRAL })
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly socketPushGateway: SocketPushGateway
  ) {}

  @ApiOperation({ summary: '根管理员登录' })
  @ApiBody({ type: SignInBodyDTO })
  @ApiResponse({ status: 401 })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Post('admin-sign-in')
  public async signInWithNormalPassportForAdmin(@Body() dto: SignInBodyDTO) {
    const result = await this.authService.signInWithNormalPassport({
      account: dto.account,
      password: dto.password,
      requiredRoles: [UserRoleTypeEnum.ADMIN],
      platform: PlatformType.WEB
    })
    return {
      userId: result.userId,
      role: result.role,
      accessToken: result.accessToken
    }
  }

  @ApiOperation({ summary: '租户管理员登录' })
  @ApiBody({ type: SignInBodyDTO })
  @ApiResponse({ status: 401 })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Post('sign-in')
  public async signInWithNormalPassportForTenantAdmin(@Body() dto: SignInBodyDTO) {
    return await this.authService.signInWithNormalPassport({
      account: dto.account,
      password: dto.password,
      requiredRoles: [UserRoleTypeEnum.TENANT_ADMIN, UserRoleTypeEnum.PLAYER],
      platform: PlatformType.MOBILE_APP
    })
  }

  @ApiOperation({ summary: '工作人员通过code登录' })
  @ApiBody({ type: SignInBodyDTO })
  @ApiResponse({ status: 401 })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Post('code-sign-in')
  public async signInWithCodePassport(@Body() dto: SignInWithCodeBodyDTO) {
    const result = await this.authService.signInWithCode({
      code: dto.code,
      requiredRoles: [
        UserRoleTypeEnum.JUDGE,
        UserRoleTypeEnum.HEAD_JUDGE,
        UserRoleTypeEnum.CHAIR,
        UserRoleTypeEnum.CHECK_IN,
        UserRoleTypeEnum.CALL_ROOM
      ],
      platform: PlatformType.MOBILE_APP
    })
    return {
      userId: result.userId,
      role: result.role,
      accessToken: result.accessToken,
      tenantId: result.tenantId
    }
  }

  @ApiOperation({ summary: '微信端登录并绑定当前微信' })
  @ApiBody({ type: WechatSignInBodyDTO })
  @ApiResponse({ status: 401 })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Post('wechat-sign-in')
  public async bindWechat(@Body() dto: WechatSignInBodyDTO) {
    const result = await this.authService.signInWithBindWechat({
      code: dto.code,
      account: dto.account,
      password: dto.password
    })
    return {
      userId: result.userId,
      role: result.role,
      accessToken: result.accessToken
    }
  }

  @ApiOperation({ summary: '微信快捷登录' })
  @ApiBody({ type: WechatQuicklySignInBodyDTO })
  @ApiResponse({ status: 401 })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Post('wechat-quickly-sign-in')
  public async signInWithWechatPassport(@Body() dto: WechatQuicklySignInBodyDTO) {
    const result = await this.authService.signInWithWechatQuickly(dto.code)
    return {
      userId: result.userId,
      role: result.role,
      accessToken: result.accessToken
    }
  }

  @ApiOperation({ summary: '微信端注册并登录' })
  @ApiBody({ type: WechatSignUpBodyDTO })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Post('wechat-sign-up')
  public async signUp(@Body() dto: WechatSignUpBodyDTO) {
    const result = await this.authService.signUpFromWechat(dto.code, dto.username, dto.password)
    return {
      userId: result.userId,
      role: result.role,
      accessToken: result.accessToken
    }
  }

  @ApiOperation({ summary: '登出' })
  @ApiBearerAuth()
  @AllowAnyAuthenticated()
  @Delete('sign-out')
  public async signOut(@Request() req: ExpressRequest) {
    return await this.authService.signOut(req.session)
  }

  @ApiOperation({ summary: '刷新令牌' })
  @ApiBody({ type: RefreshAccessTokenBodyDTO })
  @ApiResponse({ status: 200, type: String })
  @IsPublicApi()
  @Post('refresh-access-token')
  public async refreshAccessToken(@Body() dto: RefreshAccessTokenBodyDTO) {
    const oldAccessToken = dto.oldAccessToken
    const accessToken = await this.authService.refreshAccessToken(oldAccessToken)
    return accessToken
  }

  @ApiTags('player', 'tenant-admin')
  @ApiOperation({ summary: '获取我的账号信息' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200 })
  @AllowAnyAuthenticated()
  @Get('/account')
  public async getMyAccountInfo(@Request() req: ExpressRequest) {
    const userId = req.session.userId
    const passportUsername = await this.authService.getNormalPassportByUserId(userId)
    // username 是 Username 值对象，接口需要返回纯字符串，避免前端收到对象显示成 [object Object]
    const username =
      typeof passportUsername === 'string'
        ? passportUsername
        : ((passportUsername as any)?.value ?? (passportUsername as any)?._value ?? '')
    const permissionInfo = await this.authService.getPermissionInfo(userId, req.session.role)
    return {
      username,
      isOwner: permissionInfo.isOwner,
      subRole: permissionInfo.subRole,
      permissions: permissionInfo.permissions
    }
  }

  @ApiTags('player', 'tenant-admin')
  @ApiOperation({ summary: '修改登录名' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200 })
  @AllowAnyAuthenticated()
  @Patch('/account/username')
  public async changeUsername(@Body() dto: ChangeUsernameBodyDTO, @Request() req: ExpressRequest) {
    const userId = req.session.userId
    await this.authService.changeAccountUsername(userId, dto.username, dto.password)
  }

  @ApiTags('player', 'tenant-admin')
  @ApiOperation({ summary: '修改密码' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200 })
  @AllowAnyAuthenticated()
  @Patch('/account/password')
  public async changePassword(@Body() dto: ChangePasswordBodyDTO, @Request() req: ExpressRequest) {
    const userId = req.session.userId
    await this.authService.changeAccountPassword(userId, dto.oldPassword, dto.newPassword)
  }

  @ApiOperation({ summary: 'socket推送测试' })
  @ApiResponse({ status: 200 })
  @IsPublicApi()
  @Get('socket-test')
  public async socketTest() {
    this.socketPushGateway.sendBoardUpdate()
  }
}
