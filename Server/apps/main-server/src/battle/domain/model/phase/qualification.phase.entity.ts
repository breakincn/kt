import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../../shared/ddd/value-objects/text.vo'
import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { PhaseTypeEnum } from '../../../type/phase-type.enum'
import { Group } from '../group/group.entity'
import { PhaseSchema } from '../phase-schema/phase.schema.vo'
import { RunningStatus } from '../running-status.vo'
import { Phase, PhaseType } from './phase.entity'

export class QualificationPhase extends Phase {
  constructor(props: {
    id: ID
    name: Text
    index: number
    status: RunningStatus
    schema: PhaseSchema
    alias: PhaseAliasEnum[]
    eventId: ID
    formatId: ID
    groups: Group[]
  }) {
    super({ ...props, type: new PhaseType(PhaseTypeEnum.QUALIFICATION) })
  }
}
