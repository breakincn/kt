import { phases } from '../../../../../shared/schemas'
import { PhaseSchemaFactory } from '../../../../domain/factory/phase-schema.factory'
import { PhaseFactory } from '../../../../domain/factory/phase.factory'
import { Group } from '../../../../domain/model/group/group.entity'
import { KnockoutSchema } from '../../../../domain/model/phase-schema/knockout.schema.vo'
import { PhaseSchema } from '../../../../domain/model/phase-schema/phase.schema.vo'
import { QualificationSchema } from '../../../../domain/model/phase-schema/qualification.schema.vo'
import { SelectionSchema } from '../../../../domain/model/phase-schema/selection.schema.vo'
import { Phase } from '../../../../domain/model/phase/phase.entity'
import { PhaseTypeEnum } from '../../../../type/phase-type.enum'
import { KnockoutSchemaDTO, QualificationSchemaDTO, SelectionSchemaDTO } from '../../../../type/type.mapping'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type PhaseSelect = Selectable<Kyselify<typeof phases>>
type Insert = Insertable<Kyselify<typeof phases>>

export class PhaseMapper {
  public static toPO(entity: Phase): Insert {
    return {
      id: entity.id.value,
      name: entity.name.content,
      index: entity.index,
      status: entity.status.name,
      type: entity.type.name,
      schema: PhaseMapper.translateSchemaToPO(entity),
      alias: entity.alias,
      eventId: entity.eventId.value,
      formatId: entity.formatId.value
    }
  }

  public static toEntity(po: PhaseSelect, groups: Group[]): Phase {
    return PhaseFactory.create({
      id: po.id,
      name: po.name,
      index: po.index,
      status: po.status,
      type: po.type,
      schema: PhaseMapper.translatePoToSchema(po),
      eventId: po.eventId,
      formatId: po.formatId,
      groups
    })
  }

  public static translatePoToSchema(po: PhaseSelect): PhaseSchema {
    switch (po.type) {
      case PhaseTypeEnum.SELECTION:
        return PhaseSchemaFactory.createSelectionSchema(po.schema as SelectionSchemaDTO)
      case PhaseTypeEnum.QUALIFICATION:
        return PhaseSchemaFactory.createQualificationSchema(po.schema as QualificationSchemaDTO)
      case PhaseTypeEnum.ROUND_ROBIN:
        return PhaseSchemaFactory.createRoundRobinSchema(po.schema)
      case PhaseTypeEnum.KNOCKOUT:
        return PhaseSchemaFactory.createKnockoutSchema(po.schema as KnockoutSchemaDTO)
      default:
        throw new Error('Invalid phase type')
    }
  }

  public static translateSchemaToPO(phase: Phase) {
    const schema = phase.schema
    const base = {
      grade: {
        type: schema.grade.type.name,
        dimensions: schema.grade.dimensions.map((d) => ({ name: d.name, value: d.value }))
      }
    }
    switch (phase.type.name) {
      case PhaseTypeEnum.SELECTION:
        const selectionSchema = schema as SelectionSchema
        return { ...base, onFloor: selectionSchema.onFloor, promotion: selectionSchema.promotion }
      case PhaseTypeEnum.QUALIFICATION:
        const qualificationSchema = schema as QualificationSchema
        return { ...base, rounds: qualificationSchema.rounds, promotion: qualificationSchema.promotion }
      case PhaseTypeEnum.ROUND_ROBIN:
        return { ...base }
      case PhaseTypeEnum.KNOCKOUT:
        const knockoutSchema = schema as KnockoutSchema
        const steps = knockoutSchema.steps.map((s) => ({ rounds: s.rounds }))
        return { ...base, steps: steps }
      default:
        throw new Error('Invalid phase type')
    }
  }
}
