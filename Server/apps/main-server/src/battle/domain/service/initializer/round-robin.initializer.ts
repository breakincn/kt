import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { RunningStatusEnum } from '../../../type/running-status.enum'
import { BattleFactory } from '../../factory/battle.factory'
import { GroupMemberFactory } from '../../factory/group-member.factory'
import { GroupFactory } from '../../factory/group.factory'
import { RoundFactory } from '../../factory/round.factory'
import { Battle, BattleTypeEnum } from '../../model/battle/battle.entity'
import { BreakerColor, BreakerColorEnum, BreakerHBD } from '../../model/battle/breaker/breaker-hbd.vo'
import { GroupMember } from '../../model/group/group-member.entity'
import { Group } from '../../model/group/group.entity'
import { Participant } from '../../model/participant.entity'
import { Phase } from '../../model/phase/phase.entity'
import { Initializer } from './initializer'

export class RoundRobinInitializer implements Initializer {
  public async initializePhase(participantsSet: Participant[][], phase: Phase): Promise<void> {
    const participants = participantsSet.flat()
    if (phase.isFirstPhase() && !participants.every((p) => p.initialRank))
      throw new Error('Every participants must have initial rank')
    if (participants.length !== 16) throw new Error('Not correct participants, need 16')
    const numOfGroups = 4

    for (let i = 0; i < numOfGroups; i++) {
      const group = GroupFactory.create({
        id: ID.generate().value,
        index: i,
        phaseId: phase.id.value,
        members: [],
        battles: []
      })
      phase.groups.push(group)
    }

    for (let i = 0; i < participants.length; i++) {
      const groupMemberId = ID.generate()
      const groupMember = GroupMemberFactory.create({
        id: groupMemberId.value,
        groupId: phase.groups[i % numOfGroups].id.value,
        participant: participants[i],
        standing: null,
        score: null,
        round: null,
        vote: null
      })
      phase.groups[i % numOfGroups].members.push(groupMember)
      if ((i + 1) % numOfGroups === 0) phase.groups.reverse()
    }

    for (const group of phase.groups) {
      const battle1 = this.makeSpecBattle(0, [group.members[0], group.members[1]], group, phase)
      const battle2 = this.makeSpecBattle(1, [group.members[2], group.members[3]], group, phase)
      const battle3 = this.makeSpecBattle(2, [group.members[0], group.members[2]], group, phase)
      const battle4 = this.makeSpecBattle(3, [group.members[1], group.members[3]], group, phase)
      const battle5 = this.makeSpecBattle(4, [group.members[0], group.members[3]], group, phase)
      const battle6 = this.makeSpecBattle(5, [group.members[1], group.members[2]], group, phase)
      group.battles.push(battle1, battle2, battle3, battle4, battle5, battle6)
    }

    phase.groups.sort((a, b) => a.index - b.index)
  }

  private makeSpecBattle(
    index: number,
    [memberA, memberB]: [GroupMember, GroupMember],
    group: Group,
    phase: Phase
  ): Battle {
    const battleId = ID.generate()
    const battle = BattleFactory.create({
      id: battleId.value,
      status: RunningStatusEnum.NEW,
      type: BattleTypeEnum.VERSUS,
      index,
      referees: [],
      breakers: [
        new BreakerHBD(ID.generate(), memberA, new BreakerColor(BreakerColorEnum.NONE), battleId),
        new BreakerHBD(ID.generate(), memberB, new BreakerColor(BreakerColorEnum.NONE), battleId)
      ],
      rounds: [RoundFactory.create(ID.generate().value, battleId.value, 0, [], [])],
      summaries: [],
      groupId: group.id.value,
      phaseId: phase.id.value,
      phaseAlias: PhaseAliasEnum.ROUND_ROBIN,
      startFrom: null,
      endAt: null
    })
    return battle
  }
}
