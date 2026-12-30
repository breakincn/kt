import { units } from '../../../../../shared/schemas'
import { UnitFactory } from '../../../../domain/factory/unit.factory'
import { Unit } from '../../../../domain/model/match-schedule/unit.entity'
import { PhaseAliasEnum } from '../../../../type/phase-alias.enum'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof units>> & {
  sections: {
    id: string
    index: number
    phaseId: string
    unitId: string
    alias: PhaseAliasEnum
    cypher: number
  }[]
}
type Insert = Insertable<Kyselify<typeof units>>

export class UnitMapper {
  public static toEntity(unitPO: Select): Unit {
    return UnitFactory.create({
      id: unitPO.id,
      matchId: unitPO.matchId,
      index: unitPO.index,
      expectedStartFrom: unitPO.expectedStartFrom,
      expectedEndAt: unitPO.expectedEndAt,
      actualStartFrom: unitPO.actualStartFrom,
      actualEndAt: unitPO.actualEndAt,
      status: unitPO.status,
      sections: unitPO.sections,
      arenaSchema: unitPO.arenaSchema,
      tenantId: unitPO.tenantId,
      scheduleId: unitPO.scheduleId
    })
  }

  public static toPO(unit: Unit): Insert {
    return {
      id: unit.id.value,
      matchId: unit.matchId.value,
      index: unit.index,
      expectedStartFrom: unit.expectedStartFrom,
      expectedEndAt: unit.expectedEndAt,
      actualStartFrom: unit.actualStartFrom,
      actualEndAt: unit.actualEndAt,
      status: unit.status.name,
      arenaSchema: unit.arenaSchema
        ? {
            name: unit.arenaSchema.name.content,
            referees: unit.arenaSchema.referees.map((r) => r.map((id) => id.value))
          }
        : null,
      tenantId: unit.tenantId.value,
      scheduleId: unit.scheduleId.value
    }
  }
}
