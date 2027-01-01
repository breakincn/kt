import { BusinessErrorcode } from '../../../shared/exception/business-error-code'
import { BusinessException } from '../../../shared/exception/business.exception'
import { PlatformType, Session } from '../../types/payload'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { WechatPassportFactory } from '../factory/wechat-passport.factory'
import { HashedPassword } from '../model/password-hash.vo'
import { User } from '../model/user.entity'
import { Username } from '../model/username.vo'
import { CodePassportRepo } from '../port/code-passport.repo'
import { NormalPassportRepo } from '../port/normal-passport.repo'
import { UserRepo } from '../port/user.repo'
import { WechatPassportRepo } from '../port/wechat-passport.repo'
import { HttpStatus, Inject, Injectable } from '@nestjs/common'

@Injectable()
export class LoginService {
  constructor(
    @Inject(NormalPassportRepo) private readonly normalPassportRepo: NormalPassportRepo,
    @Inject(WechatPassportRepo) private readonly wechatPassportRepo: WechatPassportRepo,
    @Inject(CodePassportRepo) private readonly codePassportRepo: CodePassportRepo,
    @Inject(UserRepo) private readonly userRepo: UserRepo,
    private readonly wechatPassportFactory: WechatPassportFactory
  ) {}

  private async getUserById(userId: string) {
    const user = await this.userRepo.getUserById(userId)
    if (!user) {
      throw new BusinessException({
        code: BusinessErrorcode.USER_NOT_FOUND,
        messageKey: 'error.USER_NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND
      })
    }
    return user
  }

  async loginWithNormalPassport(props: {
    account: string
    password: string
    requiredRoles: UserRoleTypeEnum[]
    platform: PlatformType
  }): Promise<Session> {
    const normalPassport = await this.normalPassportRepo.getPassportByAccount(props.account)
    if (!normalPassport) {
      throw new BusinessException({
        code: BusinessErrorcode.USER_NOT_FOUND,
        messageKey: 'error.USER_NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND
      })
    }
    if (!normalPassport.isPasswordMatch(props.password)) {
      throw new BusinessException({
        code: BusinessErrorcode.USER_OR_PASSWORD_VERIFICATION_ERROR,
        messageKey: 'error.AUTHENTICATED_FAILED',
        statusCode: HttpStatus.UNAUTHORIZED
      })
    }
    const user = await this.getUserById(normalPassport.userId.value)
    this.checkUserRoles(user, props.requiredRoles)
    return this.generateSession(user, props.platform)
  }

  async loginWithCodePassport(props: {
    code: string
    requiredRoles: UserRoleTypeEnum[]
    platform: PlatformType
  }): Promise<Session> {
    const codePassport = await this.codePassportRepo.getPassportByCode(props.code)
    if (!codePassport) {
      throw new BusinessException({
        code: BusinessErrorcode.USER_NOT_FOUND,
        messageKey: 'error.USER_NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND
      })
    }
    const user = await this.getUserById(codePassport.userId.value)
    this.checkUserRoles(user, props.requiredRoles)
    return this.generateSession(user, props.platform)
  }

  async loginWithWechatPassport(props: {
    openId: string
    requiredRoles: UserRoleTypeEnum[]
    platform: PlatformType
  }): Promise<Session> {
    const wechatPassport = await this.wechatPassportRepo.getPassportByOpenId(props.openId)
    if (!wechatPassport) {
      throw new BusinessException({
        code: BusinessErrorcode.USER_NOT_FOUND,
        messageKey: 'error.USER_NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND
      })
    }
    const user = await this.getUserById(wechatPassport.userId.value)
    this.checkUserRoles(user, props.requiredRoles)
    return this.generateSession(user, props.platform)
  }

  async bindUserWithWechatPassport(
    userId: string,
    props: { openId: string; unionId: string | null; sessionKey: string }
  ) {
    const wechatPassport = await this.wechatPassportRepo.getPassportByUserId(userId)
    if (!wechatPassport) {
      const newWechatPassport = await this.wechatPassportFactory.create({
        openId: props.openId,
        unionId: props.unionId,
        sessionKey: props.sessionKey,
        userId
      })
      await this.wechatPassportRepo.save(newWechatPassport)
    }
    if (wechatPassport && wechatPassport.openId !== props.openId) {
      throw new BusinessException({
        code: BusinessErrorcode.OPENID_NOT_MATCH,
        messageKey: 'error.AUTHENTICATED_FAILED',
        statusCode: HttpStatus.CONFLICT
      })
    }
  }

  reLoginForSession(session: Session): Session {
    return {
      userId: session.userId,
      tenantId: session.tenantId,
      role: session.role,
      platform: session.platform,
      generatedAt: Date.now()
    }
  }

  public async getSecurityInfo(userId: string) {
    const passport = await this.normalPassportRepo.getPassportByUserId(userId)
    if (!passport) {
      throw new Error('passport not found')
    }
    return passport
  }

  public async changeUsername(userId: string, username: string, password: string) {
    const passport = await this.normalPassportRepo.getPassportByUserId(userId)
    if (!passport) {
      throw new Error('passport not found')
    }
    if (!passport.isPasswordMatch(password)) {
      throw new BusinessException({
        code: BusinessErrorcode.USER_OR_PASSWORD_VERIFICATION_ERROR,
        messageKey: 'error.AUTHENTICATED_FAILED',
        statusCode: HttpStatus.UNAUTHORIZED
      })
    }
    passport.setUsername(new Username(username))
    const isAllUniqueExceptMe = await this.normalPassportRepo.isPassportUnique(passport, {
      exceptIds: [passport.userId.value]
    })
    if (!isAllUniqueExceptMe) {
      throw new Error('Username or email or phone already exists')
    }
    await this.normalPassportRepo.save(passport)
  }

  public async changePassword(userId: string, oldPassword: string, newPassword: string) {
    const passport = await this.normalPassportRepo.getPassportByUserId(userId)
    if (!passport) {
      throw new Error('passport not found')
    }
    if (!passport.isPasswordMatch(oldPassword)) {
      throw new BusinessException({
        code: BusinessErrorcode.USER_OR_PASSWORD_VERIFICATION_ERROR,
        messageKey: 'error.AUTHENTICATED_FAILED',
        statusCode: HttpStatus.UNAUTHORIZED
      })
    }
    passport.setPassword(HashedPassword.fromPlainPassword(newPassword))
    await this.normalPassportRepo.save(passport)
  }

  public async resetPassword(userId: string, newPassword: string) {
    const passport = await this.normalPassportRepo.getPassportByUserId(userId)
    if (!passport) {
      throw new Error('passport not found')
    }
    passport.setPassword(HashedPassword.fromPlainPassword(newPassword))
    await this.normalPassportRepo.save(passport)
  }

  private checkUserRoles(user: User, requiredRoles: UserRoleTypeEnum[]) {
    if (!user.isRoleMatch(requiredRoles)) {
      throw new BusinessException({
        code: BusinessErrorcode.ROLE_NOT_MATCH,
        messageKey: 'error.AUTHENTICATED_FAILED',
        statusCode: HttpStatus.UNAUTHORIZED
      })
    }
  }

  private generateSession(user: User, platform: PlatformType) {
    const payload: Session = {
      userId: user.id.value,
      tenantId: user.tenantId?.value ?? null,
      role: user.role.name,
      platform: platform,
      generatedAt: Date.now()
    }
    return payload
  }
}
