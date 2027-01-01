import { PhaseAliasEnum } from '../../type/phase-alias.enum'
import { PhaseTypeEnum } from '../../type/phase-type.enum'
import { UnitFactory } from '../factory/unit.factory'
import { ArenaSchema } from '../model/match-schedule/arena-schema.vo'
import { MatchSchedule } from '../model/match-schedule/match-schedule.entity'
import { Section } from '../model/match-schedule/section.entity'
import { Unit } from '../model/match-schedule/unit.entity'
import { Format } from '../model/phase/format.entity'
import { Phase } from '../model/phase/phase.entity'
import { FormatRepo } from '../repo/format.repo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class MatchScheduleManageService {
  constructor(
    @Inject(FormatRepo) private readonly formatRepo: FormatRepo,
    private readonly unitFactory: UnitFactory
  ) {}

  public async updatePlans(
    schedule: MatchSchedule,
    plans: {
      id: string | null
      expectedStartFrom: Date | null
      expectedEndAt: Date | null
      sections: { id: string | null; phaseId: string; alias: PhaseAliasEnum; cypher: number }[]
      arenaSchema: { name: string; referees: string[][] } | null
    }[]
  ) {
    const match = schedule.match
    if (match.isFinished()) throw new Error('match is finished')

    const existsUnits = schedule.units
    const newUnits: Unit[] = []
    for (const [index, plan] of plans.entries()) {
      let newUnit: Unit
      if (plan.id) {
        const existedUnit = await this.getExistsUnitById(existsUnits, plan.id)
        // 旧实现命中已有单元就直接复用，编排里改的时间/阶段/舞台方案全部被丢弃，
        // 后台「保存赛程」对已有单元等于没生效。这里显式把编排写回单元。
        existedUnit.changePlanTo({
          index,
          expectedStartFrom: plan.expectedStartFrom,
          expectedEndAt: plan.expectedEndAt,
          sections: plan.sections.map(
            (section, sectionIndex) =>
              new Section(
                section.id ? new ID(section.id) : ID.generate(),
                sectionIndex,
                new ID(section.phaseId),
                existedUnit.id,
                section.alias,
                section.cypher
              )
          ),
          arenaSchema: plan.arenaSchema
            ? new ArenaSchema(
                new Text(plan.arenaSchema.name),
                plan.arenaSchema.referees.map((group) => group.map((id) => new ID(id)))
              )
            : null
        })
        newUnit = existedUnit
      } else {
        newUnit = await this.unitFactory.create({
          matchId: match.id.value,
          index,
          expectedStartFrom: plan.expectedStartFrom,
          expectedEndAt: plan.expectedEndAt,
          sections: plan.sections,
          arenaSchema: plan.arenaSchema,
          tenantId: match.tenantId.value,
          scheduleId: schedule.id.value
        })
      }
      newUnits.push(newUnit)
    }
    const formatsOfAllEvents = await this.formatRepo.getFormatsThroughMatch(match)
    await this.validateNewUnits(newUnits, formatsOfAllEvents)
    schedule.changeUnitsTo(newUnits)
  }

  private async getExistsUnitById(units: Unit[], id: string) {
    const unit = units.find((u) => u.id.value === id)
    if (!unit) throw new Error('unit not found')
    return unit
  }

  private async validateNewUnits(units: Unit[], formats: Format[]) {
    await this.validateScheduleRows(units, formats)
    await this.validateScheduleColumns(units, formats)
  }

  private async validateScheduleRows(units: Unit[], formats: Format[]) {
    for (const unit of units) {
      await this.validateSections(unit.sections, formats)
      const totalCyphers = unit.sections.reduce((a, b) => a + b.cypher, 0)
      const arenaSchema = unit.arenaSchema
      if (arenaSchema) {
        const expectedCyphers = arenaSchema.referees.length
        if (totalCyphers > expectedCyphers) throw new Error('Arena schema cyphers is not enough')
      }
    }
  }

  private async validateScheduleColumns(units: Unit[], formats: Format[]) {
    for (const [index, unit] of units.entries()) {
      unit.sections.forEach((s) => {
        const format = this.getFormatFromFormats(formats, s.phaseId.value)
        const phase = this.getPhasesFromFormats(formats, [s.phaseId.value])[0]
        const prevPhase = format.prevPhase(phase)
        if (prevPhase) {
          const prevIndex = units.findIndex((u) => u.sections.some((s) => s.phaseId.value === prevPhase.id.value))
          if (prevIndex === -1) throw new Error('prev phase should appeared before current phase')
          if (prevIndex >= index) throw new Error('prev phase should appeared before current phase')
        }
      })
    }
  }

  private async validateSections(sections: Section[], formats: Format[]) {
    const phaseIds = sections.map((s) => s.phaseId.value)
    const phases = this.getPhasesFromFormats(formats, phaseIds)
    const isPhasesSameType = phases.every((p, _i, a) => p.type.name === a[0].type.name)
    if (!isPhasesSameType) throw new Error('Section phases type not same')
    const phaseType = phases[0].type
    const totalCypher = sections.reduce((a, b) => a + b.cypher, 0)
    if (phaseType.name === PhaseTypeEnum.SELECTION) {
      if (totalCypher > 4) throw new Error('Selection cypher should not more than 4')
    } else {
      if (totalCypher > 2) throw new Error('Qualification cypher should not more than 2')
    }
    const isPhasesSameEvent = phases.length === 1 ? false : phases.every((p, _i, a) => p.eventId === a[0].eventId)
    if (isPhasesSameEvent) throw new Error('Section phases event should not be same')
  }

  private getPhasesFromFormats(formats: Format[], phaseIds: string[]) {
    const result: Phase[] = []
    const phases = formats.flatMap((f) => f.phases)
    for (const phaseId of phaseIds) {
      const phase = phases.find((p) => p.id.value === phaseId)
      if (!phase) throw new Error('Phase not found')
      result.push(phase)
    }
    return result
  }

  private getFormatFromFormats(formats: Format[], phaseId: string) {
    const format = formats.find((f) => f.phases.some((p) => p.id.value === phaseId))
    if (!format) throw new Error('Format not found')
    return format
  }
}
