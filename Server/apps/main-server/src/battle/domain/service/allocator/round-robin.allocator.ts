import { Cypher } from '../../model/arena/cypher.entity'
import { Phase } from '../../model/phase/phase.entity'
import { Allocator } from './allocator'

export class RoundRobinAllocator implements Allocator {
  constructor() {}

  public allocate(phase: Phase, cyphers: Cypher[]): void {
    if (cyphers.length === 1) {
      const battles = phase.groups.flatMap((group) => group.battles)
      cyphers[0].pendingBattleSets = battles.map((battle) => [battle])
    } else if (cyphers.length === 2) {
      const battles1 = phase.groups.flatMap((group) => group.battles).filter((battle) => battle.index % 2 === 0)
      const battles2 = phase.groups.flatMap((group) => group.battles).filter((battle) => battle.index % 2 === 1)
      cyphers[0].pendingBattleSets = battles1.map((battle) => [battle])
      cyphers[1].pendingBattleSets = battles2.map((battle) => [battle])
    } else {
      throw new Error('Not implemented')
    }
  }
}
