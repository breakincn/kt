import { Match } from '../../../../../manage/domain/model/match.entity'
import { json, values } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { MatchSchedule } from '../../../../domain/model/match-schedule/match-schedule.entity'
import { Unit } from '../../../../domain/model/match-schedule/unit.entity'
import { MatchScheduleRepo } from '../../../../domain/repo/schedule.repo'
import { MatchScheduleMapper } from '../mapper/match-schedule.mapper'
import { SectionMapper } from '../mapper/section.mapper'
import { UnitMapper } from '../mapper/unit.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { jsonArrayFrom } from 'kysely/helpers/mysql'

@Injectable()
export class MatchScheduleRepoImpl implements MatchScheduleRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getScheduleByMatch(match: Match): Promise<MatchSchedule | undefined> {
    const schedulePO = await this.getSchedulePOByMatchId(match.id.value)
    if (!schedulePO) return undefined
    const unitPOs = await this.getUnitPOsByScheduleId(schedulePO.id)
    return MatchScheduleMapper.toEntity(match, schedulePO, unitPOs)
  }

  public async save(schedule: MatchSchedule): Promise<void> {
    const schedulePO = MatchScheduleMapper.toPO(schedule)
    await this.txHost.tx.insertInto('schedules').values(schedulePO).onDuplicateKeyUpdate(schedulePO).execute()
    await this.saveUnits(schedule)
  }

  private async getSchedulePOByMatchId(matchId: string) {
    const schedulePO = await this.txHost.tx
      .selectFrom('schedules')
      .selectAll()
      .where('matchId', '=', matchId)
      .executeTakeFirst()
    return schedulePO
  }

  private async getUnitPOsByScheduleId(scheduleId: string) {
    const unitPOs = await this.txHost.tx
      .selectFrom('units')
      .selectAll()
      .select((eb) => [
        jsonArrayFrom(
          eb
            .selectFrom('sections')
            .select(['id', 'index', 'phaseId', 'unitId', 'alias', 'cypher'])
            .whereRef('sections.unitId', '=', 'units.id')
            .orderBy('index')
        ).as('sections')
      ])
      .where('scheduleId', '=', scheduleId)
      .execute()
    return unitPOs
  }

  private async saveUnits(schedule: MatchSchedule): Promise<void> {
    const newUnits = schedule.units
    const oldUnitPOs = await this.getUnitPOsByScheduleId(schedule.id.value)
    const unitsToDel = oldUnitPOs
      .filter((unitPO) => !newUnits.some((newUnit) => newUnit.id.value === unitPO.id))
      .map(UnitMapper.toEntity)
    const idsToDel = unitsToDel.map((unit) => unit.id.value)
    if (unitsToDel.length !== 0) {
      await this.txHost.tx
        .deleteFrom('units')
        .where('scheduleId', '=', schedule.id.value)
        .where('id', 'in', idsToDel)
        .execute()
    }
    const unitPOs = newUnits.map(UnitMapper.toPO)
    unitPOs.forEach((unitPO) => (unitPO.arenaSchema = json(unitPO.arenaSchema) as any))
    await this.txHost.tx
      .insertInto('units')
      .values(unitPOs)
      .onDuplicateKeyUpdate((eb) => ({
        expectedStartFrom: values(eb.ref('expectedStartFrom')),
        expectedEndAt: values(eb.ref('expectedEndAt')),
        actualStartFrom: values(eb.ref('actualStartFrom')),
        actualEndAt: values(eb.ref('actualEndAt')),
        status: values(eb.ref('status')),
        arenaSchema: values(eb.ref('arenaSchema'))
      }))
      .execute()
    await this.saveSections(newUnits)
  }

  private async saveSections(newUnits: Unit[]) {
    const sections = newUnits.flatMap((u) => u.sections)
    const sectionPOs = sections.map(SectionMapper.toPO)
    await this.txHost.tx
      .insertInto('sections')
      .values(sectionPOs)
      .onDuplicateKeyUpdate((eb) => ({
        index: eb.ref('index'),
        phaseId: eb.ref('phaseId'),
        unitId: eb.ref('unitId'),
        alias: eb.ref('alias'),
        cypher: eb.ref('cypher')
      }))
      .execute()
  }
}
