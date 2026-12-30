import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import { PhaseTypeEnum } from '../../type/phase-type.enum'
import {
  KnockoutSchemaDTO,
  QualificationSchemaDTO,
  RoundRobinSchemaDTO,
  SchemaDTO,
  SelectionSchemaDTO
} from '../../type/type.mapping'
import { Dimension } from '../model/grade-schema/dimension.vo'
import { GradeType } from '../model/grade-schema/grade-type.vo'
import { Grade } from '../model/phase-schema/grade.vo'
import { KnockoutSchema, Step } from '../model/phase-schema/knockout.schema.vo'
import { PhaseSchema } from '../model/phase-schema/phase.schema.vo'
import { QualificationSchema } from '../model/phase-schema/qualification.schema.vo'
import { RoundRobinSchema } from '../model/phase-schema/round-robin.schema.vo'
import { SelectionSchema } from '../model/phase-schema/selection.schema.vo'
import { Injectable } from '@nestjs/common'

class PhaseSchemaBuilder extends Factory<PhaseSchema> {
  constructor(entity: PhaseSchema, validators: BusinessValidator[] = []) {
    super(entity, validators)
  }
}

@Injectable()
export class PhaseSchemaFactory {
  constructor() {}

  static createSelectionSchema(schema: SelectionSchemaDTO) {
    const grade = PhaseSchemaFactory.genGradeFromSchema(schema)
    return new SelectionSchema(schema.promotion, schema.onFloor, grade)
  }

  static createQualificationSchema(schema: QualificationSchemaDTO) {
    const grade = PhaseSchemaFactory.genGradeFromSchema(schema)
    return new QualificationSchema(schema.promotion, schema.rounds, grade)
  }

  static createRoundRobinSchema(schema: RoundRobinSchemaDTO) {
    const grade = PhaseSchemaFactory.genGradeFromSchema(schema)
    return new RoundRobinSchema(grade)
  }

  static createKnockoutSchema(schema: KnockoutSchemaDTO) {
    const grade = PhaseSchemaFactory.genGradeFromSchema(schema)
    const steps = schema.steps.map((step) => new Step(step.rounds))
    return new KnockoutSchema(steps, grade)
  }

  private static genGradeFromSchema(schema: SchemaDTO) {
    const gradeType = new GradeType(schema.grade.type)
    const dimensions = schema.grade.dimensions.map((dimension) => new Dimension(dimension.name, dimension.value))
    return new Grade(gradeType, dimensions)
  }

  public async create(type: PhaseTypeEnum, schema: SchemaDTO) {
    switch (type) {
      case PhaseTypeEnum.SELECTION:
        return this.createSelectionSchema(schema as SelectionSchemaDTO)
      case PhaseTypeEnum.QUALIFICATION:
        return this.createQualificationSchema(schema as QualificationSchemaDTO)
      case PhaseTypeEnum.ROUND_ROBIN:
        return this.createRoundRobinSchema(schema as RoundRobinSchemaDTO)
      case PhaseTypeEnum.KNOCKOUT:
        return this.createKnockoutSchema(schema as KnockoutSchemaDTO)
      default:
        throw new Error('Invalid phase type')
    }
  }

  public async createSelectionSchema(schema: SelectionSchemaDTO) {
    const config = PhaseSchemaFactory.createSelectionSchema(schema)
    return new PhaseSchemaBuilder(config).build()
  }

  public async createQualificationSchema(schema: QualificationSchemaDTO) {
    const config = PhaseSchemaFactory.createQualificationSchema(schema)
    return new PhaseSchemaBuilder(config).build()
  }

  public async createRoundRobinSchema(schema: RoundRobinSchemaDTO) {
    const config = PhaseSchemaFactory.createRoundRobinSchema(schema)
    return new PhaseSchemaBuilder(config).build()
  }

  public async createKnockoutSchema(schema: KnockoutSchemaDTO) {
    const config = PhaseSchemaFactory.createKnockoutSchema(schema)
    return new PhaseSchemaBuilder(config).build()
  }
}
