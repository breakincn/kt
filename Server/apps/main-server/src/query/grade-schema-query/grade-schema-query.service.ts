import { GradeSchemaQueryRepo } from './grade-schema-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class GradeSchemaQueryService {
  constructor(@Inject(GradeSchemaQueryRepo) private readonly gradeSchemaQueryRepo: GradeSchemaQueryRepo) {}

  async getGradeSchemaList(tenantId: string) {
    const result = await this.gradeSchemaQueryRepo.getGradeSchemaList(tenantId)
    return result
  }
}
