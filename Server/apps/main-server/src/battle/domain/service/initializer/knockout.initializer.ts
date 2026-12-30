import ID from '../../../../shared/ddd/value-objects/identifier.vo'
import { PhaseAliasEnum } from '../../../type/phase-alias.enum'
import { RunningStatusEnum } from '../../../type/running-status.enum'
import { BattleFactory } from '../../factory/battle.factory'
import { GroupMemberFactory } from '../../factory/group-member.factory'
import { GroupFactory } from '../../factory/group.factory'
import { RoundFactory } from '../../factory/round.factory'
import { Battle, BattleTypeEnum } from '../../model/battle/battle.entity'
import { BreakerBye } from '../../model/battle/breaker/breaker-bye.vo'
import { BreakerColor, BreakerColorEnum, BreakerHBD } from '../../model/battle/breaker/breaker-hbd.vo'
import { BreakerTBD } from '../../model/battle/breaker/breaker-tbd.vo'
import { GroupMember } from '../../model/group/group-member.entity'
import { Group } from '../../model/group/group.entity'
import { Participant } from '../../model/participant.entity'
import { KnockoutSchema } from '../../model/phase-schema/knockout.schema.vo'
import { Phase } from '../../model/phase/phase.entity'
import { Initializer } from './initializer'

export class KnockoutInitializer implements Initializer {
  public async initializePhase(participantsSet: Participant[][], phase: Phase): Promise<void> {
    const participants = participantsSet.flat()
    const schema = phase.schema as KnockoutSchema
    if (phase.isFirstPhase() && !participants.every((p) => p.initialRank))
      throw new Error('Every participants must have initial rank')
    const scheduledMaxParticipants = schema.participants
    const scheduledMinParticipants = Math.pow(2, schema.steps.length - 1 - 1)
    if (participants.length < scheduledMinParticipants || participants.length > scheduledMaxParticipants)
      throw new Error('Not correct participants, need ' + scheduledMinParticipants + ' - ' + scheduledMaxParticipants)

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
    if (participantsSet.length === 4) this.initBattlesFromRR(group, participantsSet, phase)
    else this.initBattles(group, phase)

    phase.groups.push(group)
  }

  private initBattlesFromRR(group: Group, participantsSet: Participant[][], phase: Phase): void {
    const participantsA = participantsSet[0]
    const participantsB = participantsSet[1]
    const participantsC = participantsSet[2]
    const participantsD = participantsSet[3]
    const findMember = (participant: Participant) => {
      const member = group.members.find((m) => m.participant.id === participant.id)
      if (!member) throw new Error('Member not found')
      return member
    }
    const bronzeBattle = this.makeSpecBattle(0, [null, null], group, phase, PhaseAliasEnum.KO_BRONZE)
    const goldenBattle = this.makeSpecBattle(1, [null, null], group, phase, PhaseAliasEnum.KO_GOLDEN)
    const semiFinalBattle1 = this.makeSpecBattle(2, [null, null], group, phase, PhaseAliasEnum.KO_SEMI_FINAL)
    const semiFinalBattle2 = this.makeSpecBattle(3, [null, null], group, phase, PhaseAliasEnum.KO_SEMI_FINAL)
    const quarterFinalBattle1 = this.makeSpecBattle(
      4,
      [findMember(participantsA[0]), findMember(participantsD[1])],
      group,
      phase,
      PhaseAliasEnum.KO_QUARTER_FINAL
    )
    const quarterFinalBattle2 = this.makeSpecBattle(
      5,
      [findMember(participantsB[0]), findMember(participantsC[1])],
      group,
      phase,
      PhaseAliasEnum.KO_QUARTER_FINAL
    )
    const quarterFinalBattle3 = this.makeSpecBattle(
      6,
      [findMember(participantsC[0]), findMember(participantsB[1])],
      group,
      phase,
      PhaseAliasEnum.KO_QUARTER_FINAL
    )
    const quarterFinalBattle4 = this.makeSpecBattle(
      7,
      [findMember(participantsD[0]), findMember(participantsA[1])],
      group,
      phase,
      PhaseAliasEnum.KO_QUARTER_FINAL
    )
    group.battles.push(
      bronzeBattle,
      goldenBattle,
      semiFinalBattle1,
      semiFinalBattle2,
      quarterFinalBattle1,
      quarterFinalBattle2,
      quarterFinalBattle3,
      quarterFinalBattle4
    )
  }

  private makeSpecBattle(
    index: number,
    [memberA, memberB]: [GroupMember | null, GroupMember | null],
    group: Group,
    phase: Phase,
    phaseAlias: PhaseAliasEnum
  ): Battle {
    const battleId = ID.generate()
    const battle = BattleFactory.create({
      id: battleId.value,
      status: RunningStatusEnum.NEW,
      type: BattleTypeEnum.VERSUS,
      index,
      referees: [],
      breakers: [
        memberA
          ? new BreakerHBD(ID.generate(), memberA, new BreakerColor(BreakerColorEnum.NONE), battleId)
          : new BreakerTBD(ID.generate(), battleId),
        memberB
          ? new BreakerHBD(ID.generate(), memberB, new BreakerColor(BreakerColorEnum.NONE), battleId)
          : new BreakerTBD(ID.generate(), battleId)
      ],
      rounds: [RoundFactory.create(ID.generate().value, battleId.value, 0, [], [])],
      summaries: [],
      groupId: group.id.value,
      phaseId: phase.id.value,
      phaseAlias: phaseAlias,
      startFrom: null,
      endAt: null
    })
    return battle
  }

  private initBattles(group: Group, phase: Phase): void {
    const schema = phase.schema as KnockoutSchema
    const aliases = schema.alias.toReversed()
    let index = 0
    for (const [i, alias] of aliases.entries()) {
      const isBottom = i === aliases.length - 1
      const battles = this.makeBattleForLayer(group, phase, alias, index, isBottom)
      group.battles.push(...battles)
      index += battles.length
    }
  }

  private makeBattleForLayer(group: Group, phase: Phase, alias: PhaseAliasEnum, index: number, isBottom: boolean) {
    const numOfBattles = this.getNumOfBattlesFromAlias(alias)
    const battles: Battle[] = []
    if (!isBottom) {
      for (let i = 0, j = index; i < numOfBattles; i++, j++) {
        const battle = this.makeSpecBattle(j, [null, null], group, phase, alias)
        battles.push(battle)
      }
    } else {
      const expandedMembers = this.expandMembersToRequiredNum(group.members, numOfBattles * 2)
      const leftBattles: Battle[] = []
      const rightBattles: Battle[] = []
      for (let i = 0, j = index; i < expandedMembers.length / 2; i++, j++) {
        const positiveMember = expandedMembers[i]
        const negativeMember = expandedMembers[expandedMembers.length - 1 - i]
        const battleId = ID.generate()
        const battle = BattleFactory.create({
          id: battleId.value,
          status: RunningStatusEnum.NEW,
          index: j,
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
          rounds: [RoundFactory.create(ID.generate().value, battleId.value, 0, [], [])],
          summaries: [],
          groupId: group.id.value,
          phaseId: phase.id.value,
          phaseAlias: alias,
          startFrom: null,
          endAt: null
        })
        if (i % 2 === 0) leftBattles.splice(Math.ceil(leftBattles.length / 2), 0, battle)
        else rightBattles.splice(Math.ceil(rightBattles.length / 2), 0, battle)
      }
      battles.push(...leftBattles, ...rightBattles)
    }
    return battles
  }

  private expandMembersToRequiredNum(members: GroupMember[], requiredNum: number): (GroupMember | null)[] {
    const expandedMembers: (GroupMember | null)[] = []
    for (let i = 0; i < requiredNum; i++) {
      expandedMembers.push(members[i] || null)
    }
    return expandedMembers
  }

  private getNumOfBattlesFromAlias(alias: PhaseAliasEnum): number {
    switch (alias) {
      case PhaseAliasEnum.KO_BRONZE:
        return 1
      case PhaseAliasEnum.KO_GOLDEN:
        return 1
      case PhaseAliasEnum.KO_SEMI_FINAL:
        return 2
      case PhaseAliasEnum.KO_QUARTER_FINAL:
        return 4
      case PhaseAliasEnum.KO_TOP_16:
        return 8
      case PhaseAliasEnum.KO_TOP_32:
        return 16
      case PhaseAliasEnum.KO_TOP_64:
        return 32
      default:
        throw new Error('Invalid alias')
    }
  }
}
