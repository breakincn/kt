import { ArenaSchemaQueryRepo } from './arena-schema-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class ArenaSchemaQueryService {
  constructor(@Inject(ArenaSchemaQueryRepo) private readonly arenaSchemaQueryRepo: ArenaSchemaQueryRepo) {}

  async getArenaSchemasByMatchId(matchId: string) {
    const result = await this.arenaSchemaQueryRepo.getArenaSchemasByMatchId(matchId)
    return result
  }
}
