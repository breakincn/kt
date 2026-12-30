import { Cypher } from '../../model/arena/cypher.entity'
import { SelectionSchema } from '../../model/phase-schema/selection.schema.vo'
import { Phase } from '../../model/phase/phase.entity'
import { Allocator } from './allocator'
import _ from 'lodash'

export class SelectionAllocator implements Allocator {
  constructor() {}

  public allocate(phase: Phase, cyphers: Cypher[]): void {
    const selectionSchema = phase.schema as SelectionSchema
    const group = phase.groups[0]
    const battles = group.battles
    const battleGroups = _.chunk(battles, Math.ceil(battles.length / cyphers.length))
    const result = battleGroups.map((battles) => {
      return _.chunk(battles, selectionSchema.onFloor)
    })
    for (let i = 0; i < cyphers.length; i++) {
      cyphers[i].pendingBattleSets = result[i]
    }
  }
}
