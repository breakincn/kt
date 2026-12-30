import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { Cypher } from '../../model/arena/cypher.entity'
import { Phase } from '../../model/phase/phase.entity'
import { Allocator } from './allocator'

export class KnockoutAllocator implements Allocator {
  constructor() {}

  public allocate(phase: Phase, cyphers: Cypher[], alias: PhaseAliasEnum): void {
    if (cyphers.length === 1) {
      const battles = phase.groups.flatMap((group) => group.battles).filter((battle) => battle.phaseAlias === alias)
      cyphers[0].pendingBattleSets = battles.map((battle) => [battle])
    } else {
      throw new Error('Not implemented')
    }
  }
}
