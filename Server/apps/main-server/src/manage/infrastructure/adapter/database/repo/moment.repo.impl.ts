import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Moment } from '../../../../domain/model/moment.entity'
import { MomentRepo } from '../../../../domain/port/moment.repo'
import { MomentMapper } from '../mapper/moment.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class MomentRepoImpl implements MomentRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async save(moments: Moment[]): Promise<void> {
    const momentPOs = moments.map(MomentMapper.toPO)
    await this.txHost.tx
      .insertInto('moments')
      .values(momentPOs)
      .onDuplicateKeyUpdate((eb) => ({
        path: eb.ref('path'),
        description: eb.ref('description'),
        matchId: eb.ref('matchId'),
        tenantId: eb.ref('tenantId')
      }))
      .execute()
  }

  async getMomentById(momentId: string): Promise<Moment | undefined> {
    const query = this.txHost.tx.selectFrom('moments').selectAll().where('id', '=', momentId)
    const moment = await query.executeTakeFirst()
    if (moment) {
      return MomentMapper.toEntity(moment)
    }
  }

  async getMomentByIdAndTenantId(momentId: string, tenantId: string): Promise<Moment | undefined> {
    const query = this.txHost.tx
      .selectFrom('moments')
      .selectAll()
      .where('id', '=', momentId)
      .where('tenantId', '=', tenantId)
    const moment = await query.executeTakeFirst()
    if (moment) {
      return MomentMapper.toEntity(moment)
    }
  }

  async deleteMomentsByIdsAndTenantId(momentIds: string[], tenantId: string): Promise<void> {
    await this.txHost.tx
      .deleteFrom('moments')
      .where('id', 'in', momentIds)
      .where('tenantId', '=', tenantId)
      .execute()
  }
}
