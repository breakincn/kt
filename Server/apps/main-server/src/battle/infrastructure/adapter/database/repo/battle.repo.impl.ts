import { values } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { RoundFactory } from '../../../../domain/factory/round.factory'
import { Battle } from '../../../../domain/model/battle/battle.entity'
import { Breaker } from '../../../../domain/model/battle/breaker.entity'
import { Grading } from '../../../../domain/model/battle/grading.entity'
import { Referee } from '../../../../domain/model/battle/referee.entity'
import { Round } from '../../../../domain/model/battle/round.entity'
import { Summary } from '../../../../domain/model/battle/summary.vo'
import { BattleRepo } from '../../../../domain/repo/battle.repo'
import { ParticipantRepo } from '../../../../domain/repo/participant.repo'
import { BattleMapper, BreakerMapper, RefereeMapper } from '../mapper/battle.mapper'
import { GroupMemberMapper } from '../mapper/group-member.mapper'
import { GradingMapper, RoundMapper } from '../mapper/round.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'
import _ from 'lodash'

@Injectable()
export class BattleRepoImpl implements BattleRepo {
  constructor(
    @Inject(ParticipantRepo) private readonly participantRepo: ParticipantRepo,
    private readonly txHost: TransactionHost<MyKyselyAdapter>
  ) {}

  public async save(battles: Battle[]): Promise<void> {
    const battlePOs = battles.map(BattleMapper.toPO)
    await this.txHost.tx
      .insertInto('battles')
      .values(battlePOs)
      .onDuplicateKeyUpdate((eb) => ({
        status: values(eb.ref('status')),
        index: values(eb.ref('index')),
        type: values(eb.ref('type')),
        summaries: values(eb.ref('summaries')),
        groupId: values(eb.ref('groupId')),
        phaseId: values(eb.ref('phaseId')),
        phaseAlias: values(eb.ref('phaseAlias')),
        startFrom: values(eb.ref('startFrom')),
        endAt: values(eb.ref('endAt'))
      }))
      .execute()
    await Promise.all(battles.map((b) => this.saveBreakers(b)))
    await Promise.all(battles.map((b) => this.saveReferees(b)))
    await Promise.all(battles.map((b) => this.saveRounds(b)))
  }

  private async saveReferees(battle: Battle): Promise<void> {
    const referees = battle.referees
    const refereePOs = referees.map(RefereeMapper.toPO)
    const existedReferees = await this.getRefereesByBattleId(battle.id.value)
    const refereesToDel = existedReferees.filter((e) => !referees.find((r) => r.id.value === e.id.value))
    await this.deleteReferees(refereesToDel)
    await this.txHost.tx
      .insertInto('referees')
      .values(refereePOs)
      .onDuplicateKeyUpdate((eb) => ({
        officialId: values(eb.ref('officialId')),
        index: values(eb.ref('index')),
        name: values(eb.ref('name')),
        avatar: values(eb.ref('avatar')),
        battleId: values(eb.ref('battleId'))
      }))
      .execute()
  }

  private async deleteReferees(referees: Referee[]): Promise<void> {
    const refereeIds = referees.map((r) => r.id.value)
    await this.txHost.tx
      .deleteFrom('referees')
      .where('id', 'in', refereeIds.length === 0 ? [''] : refereeIds)
      .execute()
  }

  private async saveBreakers(battle: Battle): Promise<void> {
    const breakers = battle.breakers
    const breakerPOs = breakers.map(BreakerMapper.toPO)
    const existedBreakers = await this.getBreakersByBattleId(battle.id.value)
    const breakersToDel = existedBreakers.filter((e) => !breakers.find((b) => b.id.value === e.id.value))
    await this.deleteBreakers(breakersToDel)
    await this.txHost.tx
      .insertInto('breakers')
      .values(breakerPOs)
      .onDuplicateKeyUpdate((eb) => ({
        type: values(eb.ref('type')),
        groupMemberId: values(eb.ref('groupMemberId')),
        battleId: values(eb.ref('battleId')),
        color: values(eb.ref('color'))
      }))
      .execute()
  }

  private async deleteBreakers(breakers: Breaker[]): Promise<void> {
    const breakerIds = breakers.map((b) => b.id.value)
    await this.txHost.tx
      .deleteFrom('breakers')
      .where('id', 'in', breakerIds.length === 0 ? [''] : breakerIds)
      .execute()
  }

  private async saveRounds(battle: Battle): Promise<void> {
    const rounds = battle.rounds
    const roundPOs = rounds.map(RoundMapper.toPO)
    const existedRounds = await this.getRoundsByBattleId(battle.id.value)
    const roundsToDel = existedRounds.filter((e) => !rounds.find((r) => r.id.value === e.id.value))
    await this.deleteRounds(roundsToDel)
    await this.txHost.tx
      .insertInto('rounds')
      .values(roundPOs)
      .onDuplicateKeyUpdate((eb) => ({
        index: values(eb.ref('index')),
        battleId: values(eb.ref('battleId')),
        summaries: values(eb.ref('summaries'))
      }))
      .execute()

    const gradings = rounds.flatMap((r) => r.gradings)
    const gradingPOs = gradings.map(GradingMapper.toPO)
    const existedGradings = await this.getGradingsByRoundIds(rounds.map((r) => r.id.value))
    const gradingsToDel = existedGradings.filter((e) => !gradings.find((g) => g.id.value === e.id.value))
    await this.deleteGradings(gradingsToDel)
    await this.txHost.tx
      .insertInto('gradings')
      .values(gradingPOs)
      .onDuplicateKeyUpdate((eb) => ({
        refereeId: values(eb.ref('refereeId')),
        roundId: values(eb.ref('roundId')),
        ratings: values(eb.ref('ratings'))
      }))
      .execute()
  }

  private async deleteRounds(rounds: Round[]): Promise<void> {
    const roundIds = rounds.map((r) => r.id.value)
    await this.txHost.tx
      .deleteFrom('rounds')
      .where('id', 'in', roundIds.length === 0 ? [''] : roundIds)
      .execute()
  }

  public async delete(battles: Battle[]): Promise<void> {
    const battleIds = battles.map((b) => b.id.value)
    await this.txHost.tx
      .deleteFrom('battles')
      .where('id', 'in', battleIds.length === 0 ? [''] : battleIds)
      .execute()
  }

  public async getBattleById(battleId: string): Promise<Battle | undefined> {
    const battlePO = await this.txHost.tx
      .selectFrom('battles')
      .selectAll()
      .where('id', '=', battleId)
      .executeTakeFirst()
    if (!battlePO) return undefined
    const rounds = await this.getRoundsByBattleId(battleId)
    const breakers = await this.getBreakersByBattleId(battleId)
    const referees = await this.getRefereesByBattleId(battleId)
    const battles = BattleMapper.toEntity(battlePO, rounds, referees, breakers)
    return battles
  }

  public async getBattlesByIds(battleIds: string[]): Promise<Battle[]> {
    const battlePOs = await this.txHost.tx
      .selectFrom('battles')
      .selectAll()
      .where('id', 'in', battleIds.length === 0 ? [''] : battleIds)
      .execute()
    const allRounds = await this.getRoundsByBattleIds(battleIds)
    const allBreakers = await this.getBreakersByBattleIds(battleIds)
    const allReferees = await this.getRefereesByBattleIds(battleIds)
    const battles = battlePOs.map((po) => {
      const rounds = allRounds.filter((r) => r.battleId.value === po.id)
      const breakers = allBreakers.filter((b) => b.battleId.value === po.id)
      const referees = allReferees.filter((r) => r.battleId.value === po.id)
      return BattleMapper.toEntity(po, rounds, referees, breakers)
    })
    return battles
  }

  public async getBattlesByGroupId(groupId: string): Promise<Battle[]> {
    const battlePOs = await this.txHost.tx.selectFrom('battles').selectAll().where('groupId', '=', groupId).execute()
    const battleIds = battlePOs.map((po) => po.id)
    const allRounds = await this.getRoundsByBattleIds(battleIds)
    const allBreakers = await this.getBreakersByBattleIds(battleIds)
    const allReferees = await this.getRefereesByBattleIds(battleIds)
    const battles = battlePOs.map((po) => {
      const rounds = allRounds.filter((r) => r.battleId.value === po.id)
      const breakers = allBreakers.filter((b) => b.battleId.value === po.id)
      const referees = allReferees.filter((r) => r.battleId.value === po.id)
      return BattleMapper.toEntity(po, rounds, referees, breakers)
    })
    return battles
  }

  public async getBattlesByGroupIds(groupIds: string[]): Promise<Battle[]> {
    const battlePOs = await this.txHost.tx
      .selectFrom('battles')
      .selectAll()
      .where('groupId', 'in', groupIds.length === 0 ? [''] : groupIds)
      .execute()
    const battleIds = battlePOs.map((po) => po.id)
    const allRounds = await this.getRoundsByBattleIds(battleIds)
    const allBreakers = await this.getBreakersByBattleIds(battleIds)
    const allReferees = await this.getRefereesByBattleIds(battleIds)
    const battles = battlePOs.map((po) => {
      const rounds = allRounds.filter((r) => r.battleId.value === po.id)
      const breakers = allBreakers.filter((b) => b.battleId.value === po.id)
      const referees = allReferees.filter((r) => r.battleId.value === po.id)
      return BattleMapper.toEntity(po, rounds, referees, breakers)
    })
    return battles
  }

  private async getBreakersByBattleId(battleId: string) {
    const breakerPOs = await this.txHost.tx
      .selectFrom('breakers')
      .selectAll()
      .where('battleId', '=', battleId)
      .execute()
    const memberIds = breakerPOs.map((po) => po.groupMemberId)
    const members = await this.getMembersByMemberIds(_.compact(memberIds))
    const breakers = breakerPOs.map((po) => {
      const member = members.find((m) => m.id.value === po.groupMemberId)
      return BreakerMapper.toEntity(po, member ?? null)
    })
    return breakers
  }

  private async getBreakersByBattleIds(battleIds: string[]) {
    const breakerPOs = await this.txHost.tx
      .selectFrom('breakers')
      .selectAll()
      .where('battleId', 'in', battleIds.length === 0 ? [''] : battleIds)
      .execute()
    const memberIds = breakerPOs.map((po) => po.groupMemberId)
    const members = await this.getMembersByMemberIds(_.compact(memberIds))
    const breakers = breakerPOs.map((po) => {
      const member = members.find((m) => m.id.value === po.groupMemberId)
      return BreakerMapper.toEntity(po, member ?? null)
    })
    return breakers
  }

  private async getMembersByMemberIds(memberIds: string[]) {
    const memberPOs = await this.txHost.tx
      .selectFrom('group_members')
      .selectAll()
      .where('id', 'in', memberIds.length === 0 ? [''] : memberIds)
      .execute()
    const participantIds = memberPOs.map((po) => po.participantId)
    const participants = await this.participantRepo.getParticipantsByIds(participantIds)
    const members = memberPOs.map((po) => {
      const participant = participants.find((p) => p.id.value === po.participantId)!
      return GroupMemberMapper.toEntity(po, participant)
    })
    return members
  }

  private async getRefereesByBattleId(battleId: string) {
    const refereePOs = await this.txHost.tx
      .selectFrom('referees')
      .selectAll()
      .where('battleId', '=', battleId)
      .execute()
    const referees = refereePOs.map((po) => RefereeMapper.toEntity(po))
    return referees
  }

  private async getRefereesByBattleIds(battleIds: string[]) {
    const refereePOs = await this.txHost.tx
      .selectFrom('referees')
      .selectAll()
      .where('battleId', 'in', battleIds.length === 0 ? [''] : battleIds)
      .execute()
    const referees = refereePOs.map((po) => RefereeMapper.toEntity(po))
    return referees
  }

  private async getRoundsByBattleId(battleId: string) {
    const rounds: Round[] = []
    const roundPOs = await this.txHost.tx.selectFrom('rounds').selectAll().where('battleId', '=', battleId).execute()
    for (const roundPO of roundPOs) {
      const gradings = await this.getGradingsByRoundId(roundPO.id)
      const round = RoundFactory.create(
        roundPO.id,
        roundPO.battleId,
        roundPO.index,
        gradings,
        roundPO.summaries.map((s) => new Summary(s.breakerId, s.score, s.round, s.vote))
      )
      rounds.push(round)
    }
    return rounds
  }

  private async getRoundsByBattleIds(battleIds: string[]) {
    const rounds: Round[] = []
    const roundPOs = await this.txHost.tx
      .selectFrom('rounds')
      .selectAll()
      .where('battleId', 'in', battleIds.length === 0 ? [''] : battleIds)
      .execute()
    for (const roundPO of roundPOs) {
      const gradings = await this.getGradingsByRoundId(roundPO.id)
      const round = RoundFactory.create(
        roundPO.id,
        roundPO.battleId,
        roundPO.index,
        gradings,
        roundPO.summaries.map((s) => new Summary(s.breakerId, s.score, s.round, s.vote))
      )
      rounds.push(round)
    }
    return rounds
  }

  private async getGradingsByRoundId(roundId: string) {
    const gradingPOs = await this.txHost.tx.selectFrom('gradings').selectAll().where('roundId', '=', roundId).execute()
    const gradings = gradingPOs.map((po) => GradingMapper.toEntity(po))
    return gradings
  }

  private async getGradingsByRoundIds(roundIds: string[]) {
    const gradingPOs = await this.txHost.tx
      .selectFrom('gradings')
      .selectAll()
      .where('roundId', 'in', roundIds.length === 0 ? [''] : roundIds)
      .execute()
    const gradings = gradingPOs.map((po) => GradingMapper.toEntity(po))
    return gradings
  }

  private async deleteGradings(gradings: Grading[]) {
    const ids = gradings.map((g) => g.id.value)
    await this.txHost.tx
      .deleteFrom('gradings')
      .where('id', 'in', ids.length === 0 ? [''] : ids)
      .execute()
  }
}
