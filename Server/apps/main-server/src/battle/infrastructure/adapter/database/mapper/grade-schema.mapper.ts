import { gradeSchemas } from '../../../../../shared/schemas'
import { GradeSchemaFactory } from '../../../../domain/factory/grade-schema.factory'
import { GradeSchema } from '../../../../domain/model/grade-schema/grade.schema.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof gradeSchemas>>
type Insert = Insertable<Kyselify<typeof gradeSchemas>>

export class GradeSchemaMapper {
  public static toPO(entity: GradeSchema): Insert {
    return {
      id: entity.id.value,
      name: entity.name.content,
      type: entity.type.name,
      dimensions: entity.dimensions.map((d) => ({ name: d.name, value: d.value })),
      tenantId: entity.tenantId.value
    }
  }

  public static toEntity(po: Select): GradeSchema {
    return GradeSchemaFactory.create(
      po.id,
      po.name,
      po.type,
      po.dimensions.map((d) => ({ name: d.name, value: d.value })),
      po.tenantId
    )
  }
}
