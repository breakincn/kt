import { AccessTokenService } from './application/service/access-token.service'
import { AuthService } from './application/service/auth.service'
import { PermissionService } from './application/service/permission.service'
import { RefreshTokenService } from './application/service/refresh-token.service'
import { SubAccountService } from './application/service/sub-account.service'
import { TenantService } from './application/service/tenant.service'
import { UserService } from './application/service/user.service'
import { WechatService } from './application/service/wechat.service'
import { CodePassportFactory } from './domain/factory/code-passport.factory'
import { NormalPassportFactory } from './domain/factory/normal-passport.factory'
import { RefreshTokenFactory } from './domain/factory/refresh-token.factory'
import { TenantFactory } from './domain/factory/tenant.factory'
import { UserFactory } from './domain/factory/user.factory'
import { WechatPassportFactory } from './domain/factory/wechat-passport.factory'
import { CodePassportRepo } from './domain/port/code-passport.repo'
import { NormalPassportRepo } from './domain/port/normal-passport.repo'
import { RefreshTokenRepo } from './domain/port/refresh-token.repo'
import { SubAccountRepo } from './domain/port/sub-account.repo'
import { TenantRepo } from './domain/port/tenant.repo'
import { UserRepo } from './domain/port/user.repo'
import { WechatPassportRepo } from './domain/port/wechat-passport.repo'
import { LoginService } from './domain/service/login.service'
import { CodePassportRepoImpl } from './infrastructure/adapter/database/repo/code-passport.repo.impl'
import { NormalPassportRepoImpl } from './infrastructure/adapter/database/repo/normal-passport.repo.impl'
import { RefreshTokenRepoImpl } from './infrastructure/adapter/database/repo/refresh-token.repo.impl'
import { SubAccountRepoImpl } from './infrastructure/adapter/database/repo/sub-account.repo.impl'
import { TenantRepoImpl } from './infrastructure/adapter/database/repo/tenant.repo.impl'
import { UserRepoImpl } from './infrastructure/adapter/database/repo/user.repo.impl'
import { WechatPassportRepoImpl } from './infrastructure/adapter/database/repo/wechat-passport.repo.impl'
import { RefreshTokenCache } from './infrastructure/cache/refresh-token-cache'
import { SessionCache } from './infrastructure/cache/session-cache'
import { AuthGuard } from './infrastructure/guards/auth.guard'
import { PermissionsGuard } from './infrastructure/guards/permissions.guard'
import { RolesGuard } from './infrastructure/guards/roles.guard'
import { AuthController } from './presentation/controller/auth.controller'
import { SubAccountController } from './presentation/controller/sub-account.controller'
import { TenantController } from './presentation/controller/tenant.controller'
import { TenantsController } from './presentation/controller/tenants.controller'
import { UsersController } from './presentation/controller/users.controller'
import { ConfigService } from '@thunderbolt-breaking/config'
import { HttpModule } from '@nestjs/axios'
import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { CqrsModule } from '@nestjs/cqrs'
import { JwtModule } from '@nestjs/jwt'

const services = [
  AuthService,
  WechatService,
  UserService,
  TenantService,
  RefreshTokenService,
  AccessTokenService,
  PermissionService,
  SubAccountService
]
const domainServices = [LoginService]
const repos = [
  { provide: UserRepo, useClass: UserRepoImpl },
  { provide: TenantRepo, useClass: TenantRepoImpl },
  { provide: NormalPassportRepo, useClass: NormalPassportRepoImpl },
  { provide: WechatPassportRepo, useClass: WechatPassportRepoImpl },
  { provide: CodePassportRepo, useClass: CodePassportRepoImpl },
  { provide: RefreshTokenRepo, useClass: RefreshTokenRepoImpl },
  { provide: SubAccountRepo, useClass: SubAccountRepoImpl }
]
const factories = [
  UserFactory,
  TenantFactory,
  NormalPassportFactory,
  CodePassportFactory,
  WechatPassportFactory,
  RefreshTokenFactory
]
// 数组顺序即执行顺序：PermissionsGuard 必须排在 RolesGuard 之后
const guards = [
  { provide: APP_GUARD, useClass: AuthGuard },
  { provide: APP_GUARD, useClass: RolesGuard },
  { provide: APP_GUARD, useClass: PermissionsGuard }
]
const caches = [SessionCache, RefreshTokenCache]
@Module({
  imports: [
    HttpModule,
    CqrsModule,
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('jwt.secret') || 'thunderbolt breaking system secret'
      })
    })
  ],
  providers: [...guards, ...caches, ...services, ...domainServices, ...repos, ...factories],
  controllers: [AuthController, UsersController, TenantController, TenantsController, SubAccountController],
  exports: [UserService]
})
export class UserModule {}
