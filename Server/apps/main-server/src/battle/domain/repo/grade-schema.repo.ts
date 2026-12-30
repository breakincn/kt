import { GradeSchema } from '../model/grade-schema/grade.schema.entity'

export const GradeSchemaRepo = Symbol('GradeSchemaRepo')

export interface GradeSchemaRepo {
  getGradeSchemaById(id: string): Promise<GradeSchema | undefined>
  getGradeSchemaByIdAndTenantId(id: string, tenantId: string): Promise<GradeSchema | undefined>
  save(gradeSchema: GradeSchema): Promise<void>
  delete(gradeSchema: GradeSchema): Promise<void>
}
