import { Phase } from '../model/phase/phase.entity'

export const PhaseRepo = Symbol('PhaseRepo')

export interface PhaseRepo {
  getPhaseById(id: string): Promise<Phase | undefined>
  getPhasesByEventId(eventId: string): Promise<Phase[]>
  save(phases: Phase[]): Promise<void>
  delete(phases: Phase[]): Promise<void>
}
