import { values } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Group } from '../../../../domain/model/group/group.entity'
import { BattleRepo } from '../../../../domain/repo/battle.repo'
import { GroupRepo } from '../../../../domain/repo/group.repo'
import { ParticipantRepo } from '../../../../domain/repo/participant.repo'
import { GroupMemberMapper } from '../mapper/group-member.mapper'
import { GroupMapper } from '../mapper/group.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class GroupRepoImpl implements GroupRepo {
  constructor(
    @Inject(ParticipantRepo) private readonly participantRepo: ParticipantRepo,
    @Inject(BattleRepo) private readonly battleRepo: BattleRepo,
    private readonly txHost: TransactionHost<MyKyselyAdapter>
  ) {}

  public async getGroupById(groupId: string): Promise<Group | undefined> {
    const groupPO = await this.txHost.tx.selectFrom('groups').selectAll().where('id', '=', groupId).executeTakeFirst()
    if (!groupPO) return undefined
    const members = await this.getMemberByGroupId(groupId)
    const battles = await this.getBattleByGroupId(groupId)
    return GroupMapper.toEntity(groupPO, members, battles)
  }

  public async getGroupsByPhaseId(phaseId: string): Promise<Group[]> {
    const groupPOs = await this.txHost.tx.selectFrom('groups').selectAll().where('phaseId', '=', phaseId).execute()
    const groupIds = groupPOs.map((po) => po.id)
    const allMembers = await this.getMembersByGroupIds(groupIds)
    const allBattles = await this.getBattleByGroupIds(groupIds)
    const groups = groupPOs.map((po) => {
      const members = allMembers.filter((m) => m.groupId.value === po.id)
      const battles = allBattles.filter((b) => b.groupId.value === po.id)
      return GroupMapper.toEntity(po, members, battles)
    })
    return groups
  }

  public async save(groups: Group[]): Promise<void> {
    const groupPOs = groups.map(GroupMapper.toPO)
    await this.txHost.tx
      .insertInto('groups')
      .values(groupPOs)
      .onDuplicateKeyUpdate((eb) => ({
        index: values(eb.ref('index')),
        phaseId: values(eb.ref('phaseId'))
      }))
      .execute()
    await Promise.all(groups.map((g) => this.saveMembers(g)))
    await Promise.all(groups.map((g) => this.saveBattles(g)))
  }

  public async delete(groups: Group[]): Promise<void> {
    const groupIds = groups.map((g) => g.id.value)
    await this.txHost.tx.deleteFrom('groups').where('id', 'in', groupIds).execute()
  }

  private async saveBattles(group: Group): Promise<void> {
    const battles = group.battles
    const existsBattles = await this.battleRepo.getBattlesByGroupId(group.id.value)
    const battlesToDel = existsBattles.filter((battle) => !battles.find((b) => b.id.value === battle.id.value))
    await this.battleRepo.delete(battlesToDel)
    await this.battleRepo.save(battles)
  }

  private async saveMembers(group: Group): Promise<void> {
    const members = group.members
    const existsMembers = await this.getMemberByGroupId(group.id.value)
    const membersToDel = existsMembers.filter((member) => !members.find((m) => m.id.value === member.id.value))
    await this.txHost.tx
      .deleteFrom('group_members')
      .where(
        'id',
        'in',
        membersToDel.map((m) => m.id.value)
      )
      .execute()
    const groupMemberPOs = members.map(GroupMemberMapper.toPO)
    await this.txHost.tx
      .insertInto('group_members')
      .values(groupMemberPOs)
      .onDuplicateKeyUpdate((eb) => ({
        groupId: values(eb.ref('groupId')),
        participantId: values(eb.ref('participantId')),
        standing: values(eb.ref('standing')),
        score: values(eb.ref('score')),
        round: values(eb.ref('round')),
        vote: values(eb.ref('vote'))
      }))
      .execute()
  }

  private async getMemberByGroupId(groupId: string) {
    const memberPOs = await this.txHost.tx
      .selectFrom('group_members')
      .selectAll()
      .where('groupId', '=', groupId)
      .execute()
    const participants = await this.participantRepo.getParticipantsByIds(memberPOs.map((po) => po.participantId))
    const members = memberPOs.map((po) => {
      const participant = participants.find((p) => p.id.value === po.participantId)!
      return GroupMemberMapper.toEntity(po, participant)
    })
    return members
  }

  private async getMembersByGroupIds(groupIds: string[]) {
    const memberPOs = await this.txHost.tx
      .selectFrom('group_members')
      .selectAll()
      .where('groupId', 'in', groupIds)
      .execute()
    const participants = await this.participantRepo.getParticipantsByIds(memberPOs.map((po) => po.participantId))
    const members = memberPOs.map((po) => {
      const participant = participants.find((p) => p.id.value === po.participantId)!
      return GroupMemberMapper.toEntity(po, participant)
    })
    return members
  }

  private async getBattleByGroupId(groupId: string) {
    const battles = await this.battleRepo.getBattlesByGroupId(groupId)
    return battles
  }

  private async getBattleByGroupIds(groupIds: string[]) {
    const battles = await this.battleRepo.getBattlesByGroupIds(groupIds)
    return battles
  }
}
