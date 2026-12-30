import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { GradeSchemaQueryRepo } from './grade-schema-query.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class GradeSchemaQueryRepoImpl implements GradeSchemaQueryRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getGradeSchemaList(tenantId: string): Promise<any> {
    const sql = this.txHost.tx.selectFrom('grade_schemas').selectAll().where('tenantId', '=', tenantId)
    return await sql.execute()
  }
}
