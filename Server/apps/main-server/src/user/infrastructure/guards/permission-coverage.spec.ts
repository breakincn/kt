import { AuditLogController } from '../../../audit/audit-log.controller'
import { ArenaSchemaController } from '../../../battle/presentation/controller/arena-schema.controller'
import { BoardController } from '../../../battle/presentation/controller/board.controller'
import { FormatController } from '../../../battle/presentation/controller/format.controller'
import { GradeSchemaController } from '../../../battle/presentation/controller/grade-schema.controller'
import { ParticipantController } from '../../../battle/presentation/controller/participant.controller'
import { ScheduleController } from '../../../battle/presentation/controller/schedule.controller'
import { ImporterController } from '../../../data/presentation/controller/importer.controller'
import { ActivityController } from '../../../enroll/presentation/controller/activity.controller'
import { ApplicationController } from '../../../enroll/presentation/controller/application.controller'
import { CardController } from '../../../enroll/presentation/controller/card.controller'
import { AthleteController } from '../../../manage/presentation/controller/athlete.controller'
import { EventController } from '../../../manage/presentation/controller/event.controller'
import { MatchController } from '../../../manage/presentation/controller/match.controller'
import { MomentController } from '../../../manage/presentation/controller/moment.controller'
import { OfficialController } from '../../../manage/presentation/controller/official.controller'
import { SeasonController } from '../../../manage/presentation/controller/season.controller'
import { OfficiatingAdminController } from '../../../officiating/presentation/controller/officiating-admin.controller'
import { OfficiatingJudgeController } from '../../../officiating/presentation/controller/officiating-judge.controller'
import { OfficiatingReviewController } from '../../../officiating/presentation/controller/officiating-review.controller'
import { UploadController } from '../../../upload/presentation/controller/upload.controller'
import { AuthController } from '../../presentation/controller/auth.controller'
import { SubAccountController } from '../../presentation/controller/sub-account.controller'
import { TenantController } from '../../presentation/controller/tenant.controller'
import { TenantsController } from '../../presentation/controller/tenants.controller'
import { UsersController } from '../../presentation/controller/users.controller'
import { PermissionCode } from '../../types/permission-code.enum'
import { UserRoleTypeEnum } from '../../types/user-role-type.enum'
import { ANY_AUTHENTICATED_KEY } from '../decorators/allow-any-authenticated.decorator'
import { IS_PUBLIC_API } from '../decorators/is-public-api.decorator'
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator'
import { ROLES_KEY } from '../decorators/require-roles.decorator'
import { TENANT_OWNER_KEY } from '../decorators/require-tenant-owner.decorator'
import { METHOD_METADATA } from '@nestjs/common/constants'

// 只扫描路由元数据，不需要真实的 JWT 实现（jsonwebtoken 在 jest 下加载会报错）
jest.mock('@nestjs/jwt', () => ({ JwtService: class JwtService {} }))

const CONTROLLERS: Function[] = [
  AuthController,
  UsersController,
  TenantController,
  TenantsController,
  SubAccountController,
  AuditLogController,
  ArenaSchemaController,
  BoardController,
  FormatController,
  GradeSchemaController,
  ParticipantController,
  ScheduleController,
  ImporterController,
  ActivityController,
  ApplicationController,
  CardController,
  AthleteController,
  EventController,
  MatchController,
  MomentController,
  OfficialController,
  SeasonController,
  OfficiatingAdminController,
  OfficiatingJudgeController,
  OfficiatingReviewController,
  UploadController
]

type RouteInfo = {
  name: string
  isPublic: boolean
  roles: UserRoleTypeEnum[]
  permissions: PermissionCode[]
  requireOwner: boolean
  allowAnyAuthenticated: boolean
}

function readMeta<T>(key: string, method: Function, controller: Function): T | undefined {
  return Reflect.getMetadata(key, method) ?? Reflect.getMetadata(key, controller)
}

function collectRoutes(): RouteInfo[] {
  const routes: RouteInfo[] = []
  for (const controller of CONTROLLERS) {
    const prototype = controller.prototype
    for (const key of Object.getOwnPropertyNames(prototype)) {
      if (key === 'constructor') continue
      const method = prototype[key]
      if (typeof method !== 'function') continue
      if (Reflect.getMetadata(METHOD_METADATA, method) === undefined) continue
      routes.push({
        name: `${controller.name}.${key}`,
        isPublic: readMeta<boolean>(IS_PUBLIC_API, method, controller) === true,
        roles: readMeta<UserRoleTypeEnum[]>(ROLES_KEY, method, controller) ?? [],
        permissions: readMeta<PermissionCode[]>(PERMISSIONS_KEY, method, controller) ?? [],
        requireOwner: readMeta<boolean>(TENANT_OWNER_KEY, method, controller) === true,
        allowAnyAuthenticated: readMeta<boolean>(ANY_AUTHENTICATED_KEY, method, controller) === true
      })
    }
  }
  return routes
}

describe('权限标注覆盖', () => {
  const routes = collectRoutes()

  it('至少扫描到全部控制器路由', () => {
    expect(routes.length).toBeGreaterThan(60)
  })

  it('公开接口不得同时标注权限码或主账号校验', () => {
    const violations = routes
      .filter((r) => r.isPublic && (r.permissions.length > 0 || r.requireOwner || r.allowAnyAuthenticated))
      .map((r) => r.name)
    expect(violations).toEqual([])
  })

  it('非公开接口必须有角色、权限码、主账号或登录态标注', () => {
    const violations = routes
      .filter(
        (r) =>
          !r.isPublic &&
          r.roles.length === 0 &&
          r.permissions.length === 0 &&
          !r.requireOwner &&
          !r.allowAnyAuthenticated
      )
      .map((r) => r.name)
    expect(violations).toEqual([])
  })

  it('租户管理员可访问的路由必须带权限码、主账号或登录态标注', () => {
    const violations = routes
      .filter(
        (r) =>
          r.roles.includes(UserRoleTypeEnum.TENANT_ADMIN) &&
          r.permissions.length === 0 &&
          !r.requireOwner &&
          !r.allowAnyAuthenticated
      )
      .map((r) => r.name)
    expect(violations).toEqual([])
  })
})
