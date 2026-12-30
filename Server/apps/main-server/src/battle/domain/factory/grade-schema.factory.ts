import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { GradeTypeEnum } from '../../type/grade-type.enum'
import { Dimension } from '../model/grade-schema/dimension.vo'
import { GradeType } from '../model/grade-schema/grade-type.vo'
import { GradeSchema } from '../model/grade-schema/grade.schema.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class GradeSchemaFactory {
  constructor() {}

  public static create(
    id: string | null,
    name: string,
    type: GradeTypeEnum,
    dimensions: { name: string; value: number }[],
    tenantId: string
  ) {
    return new GradeSchema(
      id ? new ID(id) : ID.generate(),
      new Text(name),
      new GradeType(type),
      dimensions.map((d) => new Dimension(d.name, d.value)),
      new ID(tenantId)
    )
  }

  public create(name: string, type: GradeTypeEnum, dimensions: { name: string; value: number }[], tenantId: string) {
    return GradeSchemaFactory.create(null, name, type, dimensions, tenantId)
  }
}
