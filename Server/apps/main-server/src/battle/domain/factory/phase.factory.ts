import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { PhaseTypeEnum } from '../../type/phase-type.enum'
import { RunningStatusEnum } from '../../type/running-status.enum'
import { Group } from '../model/group/group.entity'
import { PhaseSchema } from '../model/phase-schema/phase.schema.vo'
import { KnockoutPhase } from '../model/phase/knockout.phase.entity'
import { Phase } from '../model/phase/phase.entity'
import { QualificationPhase } from '../model/phase/qualification.phase.entity'
import { RoundRobinPhase } from '../model/phase/round-robin.phase.entity'
import { SelectionPhase } from '../model/phase/selection.phase.entity'
import { RunningStatus } from '../model/running-status.vo'
import { Injectable } from '@nestjs/common'

class PhaseBuilder extends Factory<Phase> {
  constructor(entity: Phase, validators: BusinessValidator[] = []) {
    super(entity, validators)
  }
}

@Injectable()
export class PhaseFactory {
  constructor() {}

  static create(params: {
    id: string | null
    name: string
    index: number
    status: RunningStatusEnum
    type: PhaseTypeEnum
    schema: PhaseSchema
    eventId: string
    formatId: string
    groups: Group[]
  }) {
    const constructorProps = {
      id: params.id ? new ID(params.id) : ID.generate(),
      name: new Text(params.name),
      index: params.index,
      status: new RunningStatus(params.status),
      schema: params.schema,
      alias: params.schema.alias,
      eventId: new ID(params.eventId),
      formatId: new ID(params.formatId),
      groups: params.groups
    }
    switch (params.type) {
      case PhaseTypeEnum.SELECTION:
        return new SelectionPhase(constructorProps)
      case PhaseTypeEnum.QUALIFICATION:
        return new QualificationPhase(constructorProps)
      case PhaseTypeEnum.ROUND_ROBIN:
        return new RoundRobinPhase(constructorProps)
      case PhaseTypeEnum.KNOCKOUT:
        return new KnockoutPhase(constructorProps)
      default:
        throw new Error('Invalid phase type')
    }
  }

  public async create(
    name: string,
    index: number,
    type: PhaseTypeEnum,
    config: PhaseSchema,
    eventId: string,
    formatId: string
  ) {
    const phase = PhaseFactory.create({
      id: null,
      name,
      index,
      status: RunningStatusEnum.NEW,
      type,
      schema: config,
      eventId,
      formatId,
      groups: []
    })

    return new PhaseBuilder(phase).build()
  }
}
