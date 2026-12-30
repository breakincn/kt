export const GradeSchemaQueryRepo = Symbol('GradeSchemaQueryRepo')

export interface GradeSchemaQueryRepo {
  getGradeSchemaList(tenantId: string): Promise<any>
}
