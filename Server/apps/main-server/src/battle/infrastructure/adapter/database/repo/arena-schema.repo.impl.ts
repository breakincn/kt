import { json } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { ArenaSchema } from '../../../../domain/model/arena-schema/arena.schema.entity'
import { ArenaSchemaRepo } from '../../../../domain/repo/arena-schema.repo'
import { ArenaSchemaMapper } from '../mapper/arena-schema.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class ArenaSchemaRepoImpl implements ArenaSchemaRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getArenaSchemaById(id: string): Promise<ArenaSchema | undefined> {
    const po = await this.txHost.tx.selectFrom('arena_schemas').selectAll().where('id', '=', id).executeTakeFirst()
    if (po) return ArenaSchemaMapper.toEntity(po)
    return undefined
  }

  public async save(arenaSchema: ArenaSchema): Promise<void> {
    const po = ArenaSchemaMapper.toPO(arenaSchema)
    po.referees = json(po.referees) as any
    await this.txHost.tx.insertInto('arena_schemas').values(po).onDuplicateKeyUpdate(po).execute()
  }

  public async delete(arenaSchema: ArenaSchema): Promise<void> {
    await this.txHost.tx.deleteFrom('arena_schemas').where('id', '=', arenaSchema.id.value).execute()
  }
}
