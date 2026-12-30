import { json } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { GradeSchema } from '../../../../domain/model/grade-schema/grade.schema.entity'
import { GradeSchemaRepo } from '../../../../domain/repo/grade-schema.repo'
import { GradeSchemaMapper } from '../mapper/grade-schema.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class GradeSchemaRepoImpl implements GradeSchemaRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getGradeSchemaById(id: string): Promise<GradeSchema | undefined> {
    const po = await this.txHost.tx.selectFrom('grade_schemas').selectAll().where('id', '=', id).executeTakeFirst()
    if (po) return GradeSchemaMapper.toEntity(po)
    return undefined
  }

  public async getGradeSchemaByIdAndTenantId(id: string, tenantId: string): Promise<GradeSchema | undefined> {
    const po = await this.txHost.tx
      .selectFrom('grade_schemas')
      .selectAll()
      .where('id', '=', id)
      .where('tenantId', '=', tenantId)
      .executeTakeFirst()
    if (po) return GradeSchemaMapper.toEntity(po)
    return undefined
  }

  public async save(gradeSchema: GradeSchema): Promise<void> {
    const po = GradeSchemaMapper.toPO(gradeSchema)
    po.dimensions = json(po.dimensions) as any
    await this.txHost.tx.insertInto('grade_schemas').values(po).onDuplicateKeyUpdate(po).execute()
  }

  public async delete(gradeSchema: GradeSchema): Promise<void> {
    await this.txHost.tx.deleteFrom('grade_schemas').where('id', '=', gradeSchema.id.value).execute()
  }
}
