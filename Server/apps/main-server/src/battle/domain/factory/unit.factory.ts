import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { PhaseAliasEnum } from '../../type/phase-alias.enum'
import { RunningStatusEnum } from '../../type/running-status.enum'
import { ArenaSchema } from '../model/match-schedule/arena-schema.vo'
import { Section } from '../model/match-schedule/section.entity'
import { Unit } from '../model/match-schedule/unit.entity'
import { RunningStatus } from '../model/running-status.vo'
import { Injectable } from '@nestjs/common'

class UnitBuilder extends Factory<Unit> {
  constructor(entity: Unit, validators: BusinessValidator[] = []) {
    super(entity, validators)
  }
}

@Injectable()
export class UnitFactory {
  constructor() {}

  static create(params: {
    id: string | null
    matchId: string
    index: number
    expectedStartFrom: Date | null
    expectedEndAt: Date | null
    actualStartFrom: Date | null
    actualEndAt: Date | null
    status: RunningStatusEnum
    sections: {
      id: string | null
      phaseId: string
      unitId: string
      alias: PhaseAliasEnum
      cypher: number
    }[]
    arenaSchema: { name: string; referees: string[][] } | null
    tenantId: string
    scheduleId: string
  }) {
    return new Unit({
      id: params.id ? new ID(params.id) : ID.generate(),
      matchId: new ID(params.matchId),
      index: params.index,
      expectedStartFrom: params.expectedStartFrom,
      expectedEndAt: params.expectedEndAt,
      actualStartFrom: params.actualStartFrom,
      actualEndAt: params.actualEndAt,
      status: new RunningStatus(params.status),
      sections: params.sections.map(
        (s, index) =>
          new Section(
            s.id ? new ID(s.id) : ID.generate(),
            index,
            new ID(s.phaseId),
            new ID(s.unitId),
            s.alias,
            s.cypher
          )
      ),
      arenaSchema: params.arenaSchema
        ? new ArenaSchema(
            new Text(params.arenaSchema.name),
            params.arenaSchema.referees.map((r) => r.map((id) => new ID(id)))
          )
        : null,
      tenantId: new ID(params.tenantId),
      scheduleId: new ID(params.scheduleId)
    })
  }

  public async create(params: {
    matchId: string
    index: number
    expectedStartFrom: Date | null
    expectedEndAt: Date | null
    sections: {
      id: string | null
      phaseId: string
      alias: PhaseAliasEnum
      cypher: number
    }[]
    arenaSchema: { name: string; referees: string[][] } | null
    tenantId: string
    scheduleId: string
  }) {
    const unitId = ID.generate()
    const unit = UnitFactory.create({
      id: unitId.value,
      matchId: params.matchId,
      index: params.index,
      expectedStartFrom: params.expectedStartFrom,
      expectedEndAt: params.expectedEndAt,
      actualStartFrom: null,
      actualEndAt: null,
      status: RunningStatusEnum.NEW,
      sections: params.sections.map((s) => ({
        id: s.id,
        phaseId: s.phaseId,
        unitId: unitId.value,
        alias: s.alias,
        cypher: s.cypher
      })),
      arenaSchema: params.arenaSchema,
      tenantId: params.tenantId,
      scheduleId: params.scheduleId
    })

    return new UnitBuilder(unit).build()
  }
}
