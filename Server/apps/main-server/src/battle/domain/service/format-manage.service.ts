import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { PhaseTypeEnum } from '../../type/phase-type.enum'
import { SchemaDTO } from '../../type/type.mapping'
import { PhaseSchemaFactory } from '../factory/phase-schema.factory'
import { PhaseFactory } from '../factory/phase.factory'
import { KnockoutSchema } from '../model/phase-schema/knockout.schema.vo'
import { Format } from '../model/phase/format.entity'
import { KnockoutPhase } from '../model/phase/knockout.phase.entity'
import { Phase } from '../model/phase/phase.entity'
import { QualificationPhase } from '../model/phase/qualification.phase.entity'
import { RoundRobinPhase } from '../model/phase/round-robin.phase.entity'
import { SelectionPhase } from '../model/phase/selection.phase.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class FormatManageService {
  constructor(
    private readonly phaseFactory: PhaseFactory,
    private readonly phaseSchemaFactory: PhaseSchemaFactory
  ) {}

  public async updatePlans(
    format: Format,
    plans: {
      id: string | null
      name: string
      type: PhaseTypeEnum
      schema: SchemaDTO
    }[]
  ) {
    const event = format.event
    if (!event.isNew()) throw new Error('Event is running or finished, cannot generate phases')

    const oldPhases = format.phases
    const newPhases: Phase[] = []
    for (const [index, plan] of plans.entries()) {
      let newPhase: Phase
      if (plan.id) {
        const existedPhase = await this.getExistsPhaseById(plan.id, oldPhases)
        newPhase = existedPhase
        newPhase.name = new Text(plan.name)
        if (existedPhase.isNew()) {
          newPhase.index = index
          newPhase.schema = await this.phaseSchemaFactory.create(plan.type, plan.schema)
        }
      } else {
        const newSchema = await this.phaseSchemaFactory.create(plan.type, plan.schema)
        newPhase = await this.phaseFactory.create(
          plan.name,
          index,
          plan.type,
          newSchema,
          event.id.value,
          format.id.value
        )
      }
      newPhases.push(newPhase)
    }
    await this.validateNewPhases(newPhases)
    format.changePhasesTo(newPhases)
  }

  private async getExistsPhaseById(id: string, phases: Phase[]) {
    const phase = phases.find((p) => p.id.value === id)
    if (!phase) throw new Error('Phase not found')
    return phase
  }

  private async validateNewPhases(phases: Phase[]) {
    await this.validateOrderOfPhases(phases)
    await this.validatePromotionOfPhases(phases)
  }

  private async validateOrderOfPhases(phases: Phase[]) {
    for (let i = 0; i < phases.length; i++) {
      const currentPhase = phases[i]
      const nextPhase = phases[i + 1]
      switch (currentPhase.type.name) {
        case PhaseTypeEnum.SELECTION:
          await this.checkSelectionWithNext(nextPhase)
          break
        case PhaseTypeEnum.QUALIFICATION:
          await this.checkQualificationWithNext(nextPhase)
          break
        case PhaseTypeEnum.ROUND_ROBIN:
          await this.checkRoundRobinWithNext(nextPhase)
          break
        case PhaseTypeEnum.KNOCKOUT:
          await this.checkKnockoutWithNext(nextPhase)
          break
      }
    }
  }

  private async checkSelectionWithNext(next: Phase) {
    if (!next) return
    if (
      [
        PhaseTypeEnum.SELECTION,
        PhaseTypeEnum.QUALIFICATION,
        PhaseTypeEnum.ROUND_ROBIN,
        PhaseTypeEnum.KNOCKOUT
      ].includes(next.type.name)
    )
      return
    throw new Error('Invalid order of phases')
  }

  private async checkQualificationWithNext(next: Phase) {
    if (!next) return
    if (
      [
        PhaseTypeEnum.SELECTION,
        PhaseTypeEnum.QUALIFICATION,
        PhaseTypeEnum.ROUND_ROBIN,
        PhaseTypeEnum.KNOCKOUT
      ].includes(next.type.name)
    )
      return
    throw new Error('Invalid order of phases')
  }

  private async checkRoundRobinWithNext(next: Phase) {
    if (!next) return
    if ([PhaseTypeEnum.KNOCKOUT].includes(next.type.name)) return
    throw new Error('Invalid order of phases')
  }

  private async checkKnockoutWithNext(next: Phase) {
    if (!next) return
    if ([PhaseTypeEnum.KNOCKOUT].includes(next.type.name)) return
    throw new Error('Invalid order of phases')
  }

  private async validatePromotionOfPhases(phases: Phase[]) {
    for (let i = 0; i < phases.length; i++) {
      const prevPhase = phases[i - 1]
      const currPhase = phases[i]
      switch (currPhase.type.name) {
        case PhaseTypeEnum.SELECTION:
          await this.checkSelectionWithPrev(currPhase, prevPhase)
          break
        case PhaseTypeEnum.QUALIFICATION:
          await this.checkQualificationWithPrev(currPhase, prevPhase)
          break
        case PhaseTypeEnum.ROUND_ROBIN:
          await this.checkRoundRobinWithPrev(currPhase, prevPhase)
          break
        case PhaseTypeEnum.KNOCKOUT:
          await this.checkKnockoutWithPrev(currPhase, prevPhase)
          break
      }
    }
  }

  private async checkSelectionWithPrev(curr: SelectionPhase, prev: Phase) {
    if (!prev) return
    const prevPromotion = prev.schema.promotion
    const currPromotion = curr.schema.promotion
    if (prevPromotion <= currPromotion) throw new Error('Invalid promotion')
  }

  private async checkQualificationWithPrev(curr: QualificationPhase, prev: Phase) {
    if (!prev) return
    const prevPromotion = prev.schema.promotion
    const currPromotion = curr.schema.promotion
    if (prevPromotion / currPromotion !== 2) throw new Error('Invalid promotion')
  }

  private async checkRoundRobinWithPrev(curr: RoundRobinPhase, prev: Phase) {
    if (!prev) return
    const prevPromotion = prev.schema.promotion
    const currPromotion = curr.schema.promotion
    if (prevPromotion !== 16 || currPromotion !== 8) throw new Error('Invalid promotion')
  }

  private async checkKnockoutWithPrev(curr: KnockoutPhase, prev: Phase) {
    if (!prev) return
    const prevPromotion = prev.schema.promotion
    if ((Math.log2(prevPromotion) | 0) !== Math.log2(prevPromotion)) throw new Error('Invalid promotion')
    if (prevPromotion !== (curr.schema as KnockoutSchema).participants) throw new Error('Invalid promotion')
  }
}
