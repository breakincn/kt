import { BusinessErrorcode } from '../../../shared/exception/business-error-code'
import { BusinessException } from '../../../shared/exception/business.exception'
import { Paginate } from '../../../shared/paginate/paginate'
import { CodePassportFactory } from '../../domain/factory/code-passport.factory'
import { NormalPassportFactory } from '../../domain/factory/normal-passport.factory'
import { UserFactory } from '../../domain/factory/user.factory'
import { WechatPassportFactory } from '../../domain/factory/wechat-passport.factory'
import { Avatar } from '../../domain/model/avatar.vo'
import { Nickname } from '../../domain/model/nickname.vo'
import { User } from '../../domain/model/user.entity'
import { CodePassportRepo } from '../../domain/port/code-passport.repo'
import { NormalPassportRepo } from '../../domain/port/normal-passport.repo'
import { UserRepo } from '../../domain/port/user.repo'
import { WechatPassportRepo } from '../../domain/port/wechat-passport.repo'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { TenantService } from './tenant.service'
import { Transactional } from '@nestjs-cls/transactional'
import { HttpStatus, Inject, Injectable } from '@nestjs/common'
import { EventPublisher } from '@nestjs/cqrs'

@Injectable()
export class UserService {
  constructor(
    @Inject(UserRepo) private readonly userRepo: UserRepo,
    @Inject(CodePassportRepo) private readonly codePassportRepo: CodePassportRepo,
    @Inject(NormalPassportRepo) private readonly normalPassportRepo: NormalPassportRepo,
    @Inject(WechatPassportRepo) private readonly wechatPassportRepo: WechatPassportRepo,
    private readonly tenantService: TenantService,
    private readonly userFactory: UserFactory,
    private readonly codePassportFactory: CodePassportFactory,
    private readonly normalPassportFactory: NormalPassportFactory,
    private readonly wechatPassportFactory: WechatPassportFactory,
    private publisher: EventPublisher
  ) {}

  @Transactional()
  private async notNullUser(id: string) {
    const user = await this.userRepo.getUserById(id)
    if (!user) {
      throw new BusinessException({
        code: BusinessErrorcode.USER_NOT_FOUND,
        messageKey: 'error.USER_NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND
      })
    }
    return user
  }

  @Transactional()
  public async createOfficial(props: {
    nickname: string
    role:
      | UserRoleTypeEnum.JUDGE
      | UserRoleTypeEnum.HEAD_JUDGE
      | UserRoleTypeEnum.CHAIR
      | UserRoleTypeEnum.CHECK_IN
      | UserRoleTypeEnum.CALL_ROOM
    tenantId: string
  }) {
    const newUser = await this.userFactory.createOfficial({
      nickname: props.nickname,
      role: props.role,
      tenantId: props.tenantId
    })
    await this.userRepo.save(newUser)
    const codePassport = await this.codePassportFactory.create(newUser.id.value)
    await this.codePassportRepo.save(codePassport)
    return newUser
  }

  @Transactional()
  public async createTenantAdmin(props: {
    username: string
    password: string
    email?: string
    phone?: string
    tenantId: string
  }): Promise<User> {
    const tenant = await this.tenantService.getTenantById(props.tenantId)
    const newUser = await this.userFactory.createTenantAdmin(tenant)
    await this.userRepo.save(newUser)
    const normalPassport = await this.normalPassportFactory.create({
      username: props.username,
      email: props.email ?? null,
      phone: props.phone ?? null,
      password: props.password,
      userId: newUser.id.value
    })
    await this.normalPassportRepo.save(normalPassport)
    return newUser
  }

  @Transactional()
  public async createPlayer(props: {
    username: string
    password: string
    openId: string
    unionId: string | null
    sessionKey: string
  }): Promise<User> {
    const newUser = await this.userFactory.createPlayer()
    await this.userRepo.save(newUser)
    const normalPassport = await this.normalPassportFactory.create({
      username: props.username,
      email: null,
      phone: null,
      password: props.password,
      userId: newUser.id.value
    })
    await this.normalPassportRepo.save(normalPassport)
    const wechatPassport = await this.wechatPassportFactory.create({
      openId: props.openId,
      unionId: props.unionId,
      sessionKey: props.sessionKey,
      userId: newUser.id.value
    })
    await this.wechatPassportRepo.save(wechatPassport)
    this.publisher.mergeObjectContext(newUser).commit()
    return newUser
  }

  @Transactional()
  public async filterUsers(queryObject: { accountLike?: string; role?: UserRoleTypeEnum }, paginateObject: Paginate) {
    return await this.userRepo.queryUsers(queryObject, paginateObject)
  }

  @Transactional()
  public async getUserById(id: string): Promise<User> {
    const user = this.notNullUser(id)
    return user
  }

  @Transactional()
  public async modifyUserInfo(id: string, userInfo: { nickname: string | null; avatar: string | null }) {
    const user = await this.notNullUser(id)
    if (userInfo.nickname) user.setNickname(new Nickname(userInfo.nickname))
    user.setAvatar(userInfo.avatar ? new Avatar(userInfo.avatar) : null)
    await this.userRepo.save(user)
  }
}
