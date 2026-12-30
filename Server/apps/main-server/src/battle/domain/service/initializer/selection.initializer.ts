import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { RunningStatusEnum } from '../../../type/running-status.enum'
import { BattleFactory } from '../../factory/battle.factory'
import { GroupMemberFactory } from '../../factory/group-member.factory'
import { GroupFactory } from '../../factory/group.factory'
import { RoundFactory } from '../../factory/round.factory'
import { BattleTypeEnum } from '../../model/battle/battle.entity'
import { BreakerColor, BreakerColorEnum, BreakerHBD } from '../../model/battle/breaker/breaker-hbd.vo'
import { Participant } from '../../model/participant.entity'
import { SelectionSchema } from '../../model/phase-schema/selection.schema.vo'
import { Phase } from '../../model/phase/phase.entity'
import { Initializer } from './initializer'

export class SelectionInitializer implements Initializer {
  public async initializePhase(participantsSet: Participant[][], phase: Phase): Promise<void> {
    const selectionSchema = phase.schema as SelectionSchema
    const numOfPromoters = selectionSchema.promotion
    const participants = participantsSet.flat()
    if (participants.length < numOfPromoters) throw new Error('Not enough participants')
    // TODO participant人数不能比晋级的人数少
    const group = GroupFactory.create({
      id: ID.generate().value,
      index: 0,
      phaseId: phase.id.value,
      members: [],
      battles: []
    })

    for (const [index, participant] of participants.entries()) {
      const groupMemberId = ID.generate()
      const groupMember = GroupMemberFactory.create({
        id: groupMemberId.value,
        groupId: group.id.value,
        participant,
        standing: null,
        score: null,
        round: null,
        vote: null
      })
      const battleId = ID.generate()
      const battle = BattleFactory.create({
        id: battleId.value,
        status: RunningStatusEnum.NEW,
        type: BattleTypeEnum.SOLO,
        index,
        referees: [],
        breakers: [new BreakerHBD(ID.generate(), groupMember, new BreakerColor(BreakerColorEnum.NONE), battleId)],
        rounds: [RoundFactory.create(ID.generate().value, battleId.value, 0, [], [])],
        summaries: [],
        groupId: group.id.value,
        phaseId: phase.id.value,
        phaseAlias: PhaseAliasEnum.SELECTION,
        startFrom: null,
        endAt: null
      })
      group.members.push(groupMember)
      group.battles.push(battle)
    }

    phase.groups.push(group)
  }
}
