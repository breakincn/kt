import { LoginService } from '../../domain/service/login.service'
import { PlatformType, Session } from '../../types/payload'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { AccessTokenService } from './access-token.service'
import { PermissionService } from './permission.service'
import { RefreshTokenService } from './refresh-token.service'
import { UserService } from './user.service'
import { WechatService } from './wechat.service'
import { Transactional } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class AuthService {
  constructor(
    private readonly wechatService: WechatService,
    private readonly loginService: LoginService,
    private readonly accessTokenService: AccessTokenService,
    private readonly refreshTokenService: RefreshTokenService,
    private readonly userService: UserService,
    private readonly permissionService: PermissionService
  ) {}

  @Transactional()
  public async signInWithNormalPassport(props: {
    account: string
    password: string
    requiredRoles: UserRoleTypeEnum[]
    platform: PlatformType
  }) {
    const session = await this.loginService.loginWithNormalPassport(props)
    const accessToken = await this.accessTokenService.cache(session)
    await this.refreshTokenService.save(session)
    return this.generateLoginResult(session, accessToken)
  }

  @Transactional()
  public async signInWithCode(props: { code: string; requiredRoles: UserRoleTypeEnum[]; platform: PlatformType }) {
    const session = await this.loginService.loginWithCodePassport(props)
    const accessToken = await this.accessTokenService.cache(session)
    await this.refreshTokenService.save(session)
    return this.generateLoginResult(session, accessToken)
  }

  @Transactional()
  public async signInWithBindWechat(props: { code: string; account: string; password: string }) {
    const session = await this.loginService.loginWithNormalPassport({
      account: props.account,
      password: props.password,
      requiredRoles: [UserRoleTypeEnum.PLAYER],
      platform: PlatformType.WECHAT_MINI_PROGRAM
    })
    const wechatInfo = await this.wechatService.code2Session(props.code)
    await this.loginService.bindUserWithWechatPassport(session.userId, wechatInfo)
    const accessToken = await this.accessTokenService.cache(session)
    await this.refreshTokenService.save(session)
    return this.generateLoginResult(session, accessToken)
  }

  @Transactional()
  public async signInWithWechatQuickly(code: string) {
    const { openId } = await this.wechatService.code2Session(code)
    const session = await this.loginService.loginWithWechatPassport({
      openId,
      requiredRoles: [UserRoleTypeEnum.PLAYER],
      platform: PlatformType.WECHAT_MINI_PROGRAM
    })
    const accessToken = await this.accessTokenService.cache(session)
    await this.refreshTokenService.save(session)
    return this.generateLoginResult(session, accessToken)
  }

  @Transactional()
  public async signUpFromWechat(code: string, username: string, password: string) {
    const wechatInfo = await this.wechatService.code2Session(code)
    await this.userService.createPlayer({ username, password, ...wechatInfo })
    const session = await this.loginService.loginWithNormalPassport({
      account: username,
      password,
      requiredRoles: [UserRoleTypeEnum.PLAYER],
      platform: PlatformType.WECHAT_MINI_PROGRAM
    })
    const accessToken = await this.accessTokenService.cache(session)
    await this.refreshTokenService.save(session)
    return this.generateLoginResult(session, accessToken)
  }

  @Transactional()
  public async signOut(session: Session) {
    await this.accessTokenService.deleteFromCache(session)
    const refreshToken = this.refreshTokenService.generateToken(session)
    await this.refreshTokenService.deleteFromCache(refreshToken)
    await this.refreshTokenService.delete(session)
  }

  @Transactional()
  public async refreshAccessToken(oldAccessToken: string) {
    const oldSession = await this.accessTokenService.tokenToSession(oldAccessToken)
    const refreshTokenCached = await this.refreshTokenService.isCached(oldAccessToken)
    if (refreshTokenCached) {
      return await this.accessTokenService.getFromCache(oldSession)
    }
    await this.refreshTokenService.verify(oldSession)
    const newSession = this.loginService.reLoginForSession(oldSession)
    const accessToken = this.accessTokenService.cache(newSession)
    await this.refreshTokenService.save(newSession)
    await this.refreshTokenService.cache(oldAccessToken)
    return accessToken
  }

  public async getNormalPassportByUserId(userId: string) {
    const passport = await this.loginService.getSecurityInfo(userId)
    return passport.username
  }

  public async changeAccountUsername(userId: string, username: string, password: string) {
    await this.loginService.changeUsername(userId, username, password)
  }

  public async changeAccountPassword(userId: string, oldPassword: string, newPassword: string) {
    await this.loginService.changePassword(userId, oldPassword, newPassword)
  }

  public async getPermissionInfo(userId: string, role: UserRoleTypeEnum) {
    if (role !== UserRoleTypeEnum.TENANT_ADMIN) {
      return { isOwner: false, subRole: null, permissions: [] as string[] }
    }
    const resolved = await this.permissionService.resolve(userId)
    return {
      isOwner: resolved.isOwner,
      subRole: resolved.subRole,
      permissions: resolved.permissions
    }
  }

  private async generateLoginResult(payload: Session, accessToken: string) {
    const permissionInfo = await this.getPermissionInfo(payload.userId, payload.role)
    return {
      userId: payload.userId,
      role: payload.role,
      accessToken: accessToken,
      tenantId: payload.tenantId ?? null,
      isOwner: permissionInfo.isOwner,
      subRole: permissionInfo.subRole,
      permissions: permissionInfo.permissions
    }
  }
}
