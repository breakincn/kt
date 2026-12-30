import { MatchRepo } from '../../../manage/domain/port/match.repo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { ArenaSchemaFactory } from '../../domain/factory/arena-schema.factory'
import { ArenaSchemaRepo } from '../../domain/repo/arena-schema.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class ArenaSchemaService {
  constructor(
    @Inject(MatchRepo) private readonly matchRepo: MatchRepo,
    @Inject(ArenaSchemaRepo) private readonly arenaSchemaRepo: ArenaSchemaRepo,
    private readonly arenaSchemaFactory: ArenaSchemaFactory
  ) {}

  public async create(tenantId: string, matchId: string, name: string, referees: string[][]) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new Error('match not found')
    return this.arenaSchemaFactory.create(name, matchId, referees)
  }

  public async update(matchId: string, arenaSchemaId: string, name: string, referees: string[][]) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, matchId)
    if (!match) throw new Error('match not found')
    const arenaSchema = await this.arenaSchemaRepo.getArenaSchemaById(arenaSchemaId)
    if (!arenaSchema) throw new Error('arena schema not found')
    arenaSchema.name = new Text(name)
    arenaSchema.referees = referees.map((r) => r.map((id) => new ID(id)))
    await this.arenaSchemaRepo.save(arenaSchema)
  }

  public async delete(matchId: string, arenaSchemaId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, matchId)
    if (!match) throw new Error('match not found')
    const arenaSchema = await this.arenaSchemaRepo.getArenaSchemaById(arenaSchemaId)
    if (!arenaSchema) throw new Error('arena schema not found')
    await this.arenaSchemaRepo.delete(arenaSchema)
  }
}
