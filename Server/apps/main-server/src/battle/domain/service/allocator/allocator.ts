import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { Cypher } from '../../model/arena/cypher.entity'
import { Phase } from '../../model/phase/phase.entity'

export interface Allocator {
  allocate(phase: Phase, cyphers: Cypher[], alias: PhaseAliasEnum): void
}
