import { MatchRepo } from '../../../manage/domain/port/match.repo'
import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { ArenaSchemaFactory } from '../../domain/factory/arena-schema.factory'
import { ArenaSchemaRepo } from '../../domain/repo/arena-schema.repo'
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common'

@Injectable()
export class ArenaSchemaService {
  constructor(
    @Inject(MatchRepo) private readonly matchRepo: MatchRepo,
    @Inject(ArenaSchemaRepo) private readonly arenaSchemaRepo: ArenaSchemaRepo,
    private readonly arenaSchemaFactory: ArenaSchemaFactory
  ) {}

  public async create(tenantId: string, matchId: string, name: string, referees: string[][]) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new NoPermissionToAccessResourceException()
    const arenaSchema = await this.arenaSchemaFactory.create(name, matchId, referees)
    // 旧实现只 create 不 save，方案永远不会落库
    await this.arenaSchemaRepo.save(arenaSchema)
    return arenaSchema
  }

  public async update(tenantId: string, matchId: string, arenaSchemaId: string, name: string, referees: string[][]) {
    const arenaSchema = await this.getOwnedArenaSchema(tenantId, matchId, arenaSchemaId)
    if (!name?.trim()) throw new BadRequestException('方案名称不能为空')
    arenaSchema.name = new Text(name.trim())
    arenaSchema.referees = referees.map((r) => r.map((id) => new ID(id)))
    await this.arenaSchemaRepo.save(arenaSchema)
  }

  public async delete(tenantId: string, matchId: string, arenaSchemaId: string) {
    const arenaSchema = await this.getOwnedArenaSchema(tenantId, matchId, arenaSchemaId)
    await this.arenaSchemaRepo.delete(arenaSchema)
  }

  public async assertMatchOfTenant(tenantId: string, matchId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new NoPermissionToAccessResourceException()
  }

  /** 旧实现把 matchId 当 tenantId 传，越权校验形同虚设；这里按租户 + 赛事双重校验 */
  private async getOwnedArenaSchema(tenantId: string, matchId: string, arenaSchemaId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new NoPermissionToAccessResourceException()
    const arenaSchema = await this.arenaSchemaRepo.getArenaSchemaById(arenaSchemaId)
    if (!arenaSchema) throw new NotFoundException('屏幕配置方案不存在')
    if (arenaSchema.matchId.value !== matchId) throw new NoPermissionToAccessResourceException()
    return arenaSchema
  }
}
