import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { RunningStatusEnum } from '../../../type/running-status.enum'
import { BattleFactory } from '../../factory/battle.factory'
import { GroupMemberFactory } from '../../factory/group-member.factory'
import { GroupFactory } from '../../factory/group.factory'
import { RoundFactory } from '../../factory/round.factory'
import { BattleTypeEnum } from '../../model/battle/battle.entity'
import { BreakerBye } from '../../model/battle/breaker/breaker-bye.vo'
import { BreakerColor, BreakerColorEnum, BreakerHBD } from '../../model/battle/breaker/breaker-hbd.vo'
import { GroupMember } from '../../model/group/group-member.entity'
import { Participant } from '../../model/participant.entity'
import { QualificationSchema } from '../../model/phase-schema/qualification.schema.vo'
import { Phase } from '../../model/phase/phase.entity'
import { Initializer } from './initializer'

export class QualificationInitializer implements Initializer {
  public async initializePhase(participantsSet: Participant[][], phase: Phase): Promise<void> {
    const participants = participantsSet.flat()
    if (phase.isFirstPhase() && !participants.every((p) => p.initialRank))
      throw new Error('Every participants must have initial rank')
    const qualificationSchema = phase.schema as QualificationSchema
    const numOfPromoters = qualificationSchema.promotion
    if (participants.length < numOfPromoters) throw new Error('Not enough participants')
    if (participants.length > numOfPromoters * 2) throw new Error('Too many participants')
    const group = GroupFactory.create({
      id: ID.generate().value,
      index: 0,
      phaseId: phase.id.value,
      members: [],
      battles: []
    })

    for (const participant of participants) {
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
      group.members.push(groupMember)
    }

    const expandedMembers = this.expandMembersToRequiredNum(group.members, numOfPromoters)

    for (let i = 0; i < expandedMembers.length / 2; i++) {
      const positiveMember = expandedMembers[i]
      const negativeMember = expandedMembers[expandedMembers.length - 1 - i]
      const battleId = ID.generate()
      const battle = BattleFactory.create({
        id: battleId.value,
        status: RunningStatusEnum.NEW,
        index: i,
        type: BattleTypeEnum.VERSUS,
        referees: [],
        breakers: [
          positiveMember
            ? new BreakerHBD(ID.generate(), positiveMember, new BreakerColor(BreakerColorEnum.TBD), battleId)
            : new BreakerBye(ID.generate(), battleId),
          negativeMember
            ? new BreakerHBD(ID.generate(), negativeMember, new BreakerColor(BreakerColorEnum.TBD), battleId)
            : new BreakerBye(ID.generate(), battleId)
        ],
        rounds: Array.from({ length: qualificationSchema.rounds }, (_unused, roundIndex) =>
          RoundFactory.create(ID.generate().value, battleId.value, roundIndex, [], [])
        ),
        summaries: [],
        groupId: group.id.value,
        phaseId: phase.id.value,
        phaseAlias: PhaseAliasEnum.QUALIFICATION,
        startFrom: null,
        endAt: null
      })
      group.battles.push(battle)
    }
    phase.groups.push(group)
  }

  private expandMembersToRequiredNum(members: GroupMember[], requiredNum: number): (GroupMember | null)[] {
    const expandedMembers: (GroupMember | null)[] = []
    for (let i = 0; i < requiredNum; i++) {
      expandedMembers.push(members[i] || null)
    }
    return expandedMembers
  }
}
