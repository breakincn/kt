import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { GradeSchemaFactory } from '../../domain/factory/grade-schema.factory'
import { Dimension } from '../../domain/model/grade-schema/dimension.vo'
import { GradeType } from '../../domain/model/grade-schema/grade-type.vo'
import { GradeSchemaRepo } from '../../domain/repo/grade-schema.repo'
import { GradeTypeEnum } from '../../type/grade-type.enum'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class GradeSchemaService {
  constructor(
    @Inject(GradeSchemaRepo) private readonly gradeSchemaRepo: GradeSchemaRepo,
    private readonly gradeSchemaFactory: GradeSchemaFactory
  ) {}

  public async create(
    tenantId: string,
    name: string,
    type: GradeTypeEnum,
    dimensions: { name: string; value: number }[]
  ) {
    const gradeSchema = this.gradeSchemaFactory.create(name, type, dimensions, tenantId)
    await this.gradeSchemaRepo.save(gradeSchema)
  }

  public async update(
    tenantId: string,
    id: string,
    name: string,
    type: GradeTypeEnum,
    dimensions: { name: string; value: number }[]
  ) {
    const gradeSchema = await this.gradeSchemaRepo.getGradeSchemaByIdAndTenantId(id, tenantId)
    if (!gradeSchema) throw new Error('grade schema not found')
    gradeSchema.name = new Text(name)
    gradeSchema.type = new GradeType(type)
    gradeSchema.dimensions = dimensions.map((d) => new Dimension(d.name, d.value))
    await this.gradeSchemaRepo.save(gradeSchema)
  }

  public async delete(tenantId: string, id: string) {
    const gradeSchema = await this.gradeSchemaRepo.getGradeSchemaByIdAndTenantId(id, tenantId)
    if (!gradeSchema) throw new Error('grade schema not found')
    await this.gradeSchemaRepo.delete(gradeSchema)
  }
}
