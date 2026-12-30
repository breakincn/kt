import { Unit } from '../model/match-schedule/unit.entity'

export const UnitRepo = Symbol('UnitRepo')

export interface UnitRepo {
  getUnitById(id: string): Promise<Unit>
}
