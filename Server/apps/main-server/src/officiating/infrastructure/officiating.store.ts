import { MyKyselyAdapter } from '../../shared/schemas/kysely'
import { OfficialFunctionTypeEnum } from '../../manage/types/official-function-type.enum'
import { JudgingRule } from '../domain/judging-rule'
import ID from '../../shared/ddd/value-objects/identifier.vo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class OfficiatingStore {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  get tx() {
    return this.txHost.tx
  }

  async getBattleBundle(battleId: string, tenantId: string) {
    return this.tx
      .selectFrom('battles')
      .innerJoin('groups', 'groups.id', 'battles.groupId')
      .innerJoin('phases', 'phases.id', 'battles.phaseId')
      .innerJoin('events', 'events.id', 'phases.eventId')
      .innerJoin('matches', 'matches.id', 'events.matchId')
      .select([
        'battles.id as battleId',
        'battles.type as battleType',
        'battles.index as battleIndex',
        'battles.status as battleStatus',
        'battles.phaseAlias as phaseAlias',
        'groups.id as groupId',
        'phases.id as phaseId',
        'phases.name as phaseName',
        'phases.type as phaseType',
        'phases.schema as phaseSchema',
        'events.id as eventId',
        'events.name as eventName',
        'matches.id as matchId',
        'matches.tenantId as tenantId'
      ])
      .where('battles.id', '=', battleId)
      .where('matches.tenantId', '=', tenantId)
      .executeTakeFirst()
  }

  async getBattleBundleForMatch(battleId: string) {
    return this.tx
      .selectFrom('battles')
      .innerJoin('groups', 'groups.id', 'battles.groupId')
      .innerJoin('phases', 'phases.id', 'battles.phaseId')
      .innerJoin('events', 'events.id', 'phases.eventId')
      .innerJoin('matches', 'matches.id', 'events.matchId')
      .select([
        'battles.id as battleId',
        'battles.type as battleType',
        'battles.index as battleIndex',
        'battles.status as battleStatus',
        'battles.phaseAlias as phaseAlias',
        'groups.id as groupId',
        'phases.id as phaseId',
        'phases.name as phaseName',
        'phases.type as phaseType',
        'phases.schema as phaseSchema',
        'events.id as eventId',
        'events.name as eventName',
        'matches.id as matchId',
        'matches.tenantId as tenantId'
      ])
      .where('battles.id', '=', battleId)
      .executeTakeFirst()
  }

  async getBreakersOfBattle(battleId: string) {
    return this.tx
      .selectFrom('breakers')
      .leftJoin('group_members', 'group_members.id', 'breakers.groupMemberId')
      .leftJoin('participants', 'participants.id', 'group_members.participantId')
      .select([
        'breakers.id as breakerId',
        'breakers.type as breakerType',
        'breakers.color as color',
        'breakers.groupMemberId as groupMemberId',
        'group_members.participantId as participantId',
        'participants.name as name',
        'participants.bibNo as bibNo'
      ])
      .where('breakers.battleId', '=', battleId)
      .orderBy('breakers.id')
      .execute()
  }

  async getRoundsOfBattle(battleId: string) {
    return this.tx
      .selectFrom('rounds')
      .select(['id', 'index', 'battleId', 'summaries'])
      .where('battleId', '=', battleId)
      .orderBy('index')
      .orderBy('id')
      .execute()
  }

  async getMatchStaff(matchId: string, tenantId: string) {
    return this.tx
      .selectFrom('officials')
      .leftJoin('users', 'users.id', 'officials.userId')
      .leftJoin('code_passports', 'code_passports.userId', 'officials.userId')
      .select([
        'officials.id as officialId',
        'officials.name as name',
        'officials.functionType as functionType',
        'officials.userId as userId',
        'officials.matchId as matchId',
        'officials.tenantId as tenantId',
        'users.role as userRole',
        'users.isBlocked as isBlocked',
        'users.tenantId as userTenantId',
        'code_passports.code as loginCode'
      ])
      .where('officials.matchId', '=', matchId)
      .where('officials.tenantId', '=', tenantId)
      .orderBy('officials.id')
      .execute()
  }

  async getReviewerAssignment(userId: string, matchId: string, tenantId: string) {
    return this.tx
      .selectFrom('officials')
      .innerJoin('users', 'users.id', 'officials.userId')
      .select([
        'officials.id as officialId',
        'officials.functionType as functionType',
        'users.role as userRole',
        'users.isBlocked as isBlocked',
        'users.tenantId as userTenantId'
      ])
      .where('officials.userId', '=', userId)
      .where('officials.matchId', '=', matchId)
      .where('officials.tenantId', '=', tenantId)
      .where('officials.functionType', 'in', [OfficialFunctionTypeEnum.HEAD_JUDGE, OfficialFunctionTypeEnum.CHAIR])
      .executeTakeFirst()
  }

  async hasTaskInGroup(groupId: string, userId: string) {
    const row = await this.tx
      .selectFrom('officiating_tasks')
      .innerJoin('officiating_publications', 'officiating_publications.id', 'officiating_tasks.publicationId')
      .select(['officiating_tasks.id'])
      .where('officiating_publications.groupId', '=', groupId)
      .where('officiating_publications.status', '=', 'published')
      .where('officiating_tasks.userId', '=', userId)
      .executeTakeFirst()
    return !!row
  }

  async getTaskOfUserOnPublication(publicationId: string, userId: string) {
    return this.tx
      .selectFrom('officiating_tasks')
      .selectAll()
      .where('publicationId', '=', publicationId)
      .where('userId', '=', userId)
      .executeTakeFirst()
  }

  async getRuleConfigById(id: string, tenantId: string) {
    return this.tx
      .selectFrom('officiating_rule_configs')
      .selectAll()
      .where('id', '=', id)
      .where('tenantId', '=', tenantId)
      .executeTakeFirst()
  }

  async getLatestRuleConfig(eventId: string, phaseId: string, tenantId: string) {
    const forPhase = await this.tx
      .selectFrom('officiating_rule_configs')
      .selectAll()
      .where('tenantId', '=', tenantId)
      .where('eventId', '=', eventId)
      .where('phaseId', '=', phaseId)
      .orderBy('version', 'desc')
      .executeTakeFirst()
    if (forPhase) return forPhase
    return this.tx
      .selectFrom('officiating_rule_configs')
      .selectAll()
      .where('tenantId', '=', tenantId)
      .where('eventId', '=', eventId)
      .where('phaseId', 'is', null)
      .orderBy('version', 'desc')
      .executeTakeFirst()
  }

  async getRuleConfigsByEvent(eventId: string, tenantId: string) {
    return this.tx
      .selectFrom('officiating_rule_configs')
      .selectAll()
      .where('tenantId', '=', tenantId)
      .where('eventId', '=', eventId)
      .orderBy('version', 'desc')
      .execute()
  }

  async getNextRuleVersion(eventId: string, tenantId: string) {
    const row = await this.tx
      .selectFrom('officiating_rule_configs')
      .select((eb) => eb.fn.max('version').as('maxVersion'))
      .where('eventId', '=', eventId)
      .where('tenantId', '=', tenantId)
      .executeTakeFirst()
    return Number(row?.maxVersion || 0) + 1
  }

  async createRuleConfig(input: {
    tenantId: string
    eventId: string
    phaseId: string | null
    name: string
    config: JudgingRule
    version: number
    createdBy: string
  }) {
    const id = ID.generate().value
    await this.tx
      .insertInto('officiating_rule_configs')
      .values({
        id,
        tenantId: input.tenantId,
        eventId: input.eventId,
        phaseId: input.phaseId,
        name: input.name,
        config: input.config as any,
        version: input.version,
        createdBy: input.createdBy,
        createdAt: new Date()
      })
      .execute()
    return id
  }

  async getPublicationById(id: string) {
    return this.tx.selectFrom('officiating_publications').selectAll().where('id', '=', id).executeTakeFirst()
  }

  async getPublicationByBattle(battleId: string) {
    return this.tx
      .selectFrom('officiating_publications')
      .selectAll()
      .where('battleId', '=', battleId)
      .executeTakeFirst()
  }

  async getTasksByPublication(publicationId: string) {
    return this.tx
      .selectFrom('officiating_tasks')
      .selectAll()
      .where('publicationId', '=', publicationId)
      .orderBy('createdAt')
      .orderBy('id')
      .execute()
  }

  async lockPublication(publicationId: string) {
    return this.tx
      .selectFrom('officiating_publications')
      .selectAll()
      .where('id', '=', publicationId)
      .forUpdate()
      .executeTakeFirst()
  }

  async lockPublicationByBattle(battleId: string) {
    return this.tx
      .selectFrom('officiating_publications')
      .selectAll()
      .where('battleId', '=', battleId)
      .forUpdate()
      .executeTakeFirst()
  }

  async lockGroup(groupId: string) {
    return this.tx.selectFrom('groups').select(['id']).where('id', '=', groupId).forUpdate().executeTakeFirst()
  }

  async lockBattleRow(battleId: string) {
    return this.tx.selectFrom('battles').select(['id']).where('id', '=', battleId).forUpdate().executeTakeFirst()
  }

  async getTaskById(taskId: string) {
    return this.tx.selectFrom('officiating_tasks').selectAll().where('id', '=', taskId).executeTakeFirst()
  }

  async getRefereesOfBattle(battleId: string) {
    return this.tx.selectFrom('referees').selectAll().where('battleId', '=', battleId).execute()
  }

  async getUserBriefs(userIds: string[]) {
    const ids = [...new Set(userIds.filter(Boolean))]
    if (ids.length === 0) return []
    return this.tx.selectFrom('users').select(['id', 'nickname', 'role']).where('id', 'in', ids).execute()
  }

  async getCorrectionCasesByPublication(publicationId: string) {
    return this.tx
      .selectFrom('officiating_correction_cases')
      .selectAll()
      .where('publicationId', '=', publicationId)
      .orderBy('createdAt', 'desc')
      .orderBy('id', 'desc')
      .execute()
  }

  async getActiveCorrectionByPublication(publicationId: string) {
    return this.tx
      .selectFrom('officiating_correction_cases')
      .selectAll()
      .where('publicationId', '=', publicationId)
      .where('status', 'in', ['requested', 'approved', 'resubmitted'])
      .orderBy('createdAt', 'desc')
      .executeTakeFirst()
  }

  async lockActiveCorrectionByPublication(publicationId: string) {
    return this.tx
      .selectFrom('officiating_correction_cases')
      .selectAll()
      .where('publicationId', '=', publicationId)
      .where('status', 'in', ['requested', 'approved', 'resubmitted'])
      .orderBy('createdAt', 'desc')
      .forUpdate()
      .executeTakeFirst()
  }

  async getCorrectionCaseById(caseId: string) {
    return this.tx
      .selectFrom('officiating_correction_cases')
      .selectAll()
      .where('id', '=', caseId)
      .executeTakeFirst()
  }

  async lockCorrectionCase(caseId: string) {
    return this.tx
      .selectFrom('officiating_correction_cases')
      .selectAll()
      .where('id', '=', caseId)
      .forUpdate()
      .executeTakeFirst()
  }

  async getActiveCorrectionByTask(taskId: string) {
    return this.tx
      .selectFrom('officiating_correction_cases')
      .selectAll()
      .where('taskId', '=', taskId)
      .where('status', 'in', ['approved', 'resubmitted'])
      .orderBy('createdAt', 'desc')
      .executeTakeFirst()
  }

  async getGroupsForMatch(matchId: string, tenantId: string) {
    return this.tx
      .selectFrom('groups')
      .innerJoin('phases', 'phases.id', 'groups.phaseId')
      .innerJoin('events', 'events.id', 'phases.eventId')
      .innerJoin('matches', 'matches.id', 'events.matchId')
      .select([
        'groups.id as groupId',
        'groups.index as groupIndex',
        'phases.id as phaseId',
        'phases.name as phaseName',
        'phases.type as phaseType',
        'events.id as eventId',
        'events.name as eventName',
        'matches.id as matchId',
        'matches.tenantId as tenantId'
      ])
      .where('matches.id', '=', matchId)
      .where('matches.tenantId', '=', tenantId)
      .orderBy('events.id')
      .orderBy('phases.index')
      .orderBy('groups.index')
      .execute()
  }

  async getBattleBreakersForMatch(matchId: string, tenantId: string) {
    return this.tx
      .selectFrom('breakers')
      .innerJoin('battles', 'battles.id', 'breakers.battleId')
      .innerJoin('phases', 'phases.id', 'battles.phaseId')
      .innerJoin('events', 'events.id', 'phases.eventId')
      .innerJoin('matches', 'matches.id', 'events.matchId')
      .select([
        'breakers.id as breakerId',
        'breakers.type as breakerType',
        'breakers.color as color',
        'breakers.groupMemberId as groupMemberId',
        'battles.id as battleId',
        'battles.index as battleIndex',
        'battles.type as battleType',
        'battles.status as battleStatus',
        'battles.startFrom as battleStartFrom',
        'battles.phaseAlias as phaseAlias',
        'phases.id as phaseId',
        'phases.name as phaseName',
        'phases.type as phaseType',
        'events.id as eventId',
        'events.name as eventName',
        'matches.id as matchId',
        'matches.tenantId as tenantId'
      ])
      .where('matches.id', '=', matchId)
      .where('matches.tenantId', '=', tenantId)
      .orderBy('events.id')
      .orderBy('battles.index')
      .orderBy('breakers.id')
      .execute()
  }

  async getBreakerSlot(breakerId: string) {
    return this.tx
      .selectFrom('breakers')
      .innerJoin('battles', 'battles.id', 'breakers.battleId')
      .innerJoin('phases', 'phases.id', 'battles.phaseId')
      .innerJoin('events', 'events.id', 'phases.eventId')
      .innerJoin('matches', 'matches.id', 'events.matchId')
      .select([
        'breakers.id as breakerId',
        'breakers.type as breakerType',
        'breakers.color as color',
        'breakers.groupMemberId as groupMemberId',
        'battles.id as battleId',
        'battles.index as battleIndex',
        'battles.type as battleType',
        'battles.status as battleStatus',
        'battles.startFrom as battleStartFrom',
        'battles.phaseAlias as phaseAlias',
        'phases.id as phaseId',
        'phases.name as phaseName',
        'phases.type as phaseType',
        'events.id as eventId',
        'events.name as eventName',
        'matches.id as matchId',
        'matches.tenantId as tenantId'
      ])
      .where('breakers.id', '=', breakerId)
      .executeTakeFirst()
  }

  async getAdvancementMappingsByMatch(matchId: string) {
    return this.tx
      .selectFrom('officiating_advancement_mappings')
      .selectAll()
      .where('matchId', '=', matchId)
      .orderBy('createdAt', 'desc')
      .execute()
  }

  async getAdvancementMappingById(mappingId: string) {
    return this.tx
      .selectFrom('officiating_advancement_mappings')
      .selectAll()
      .where('id', '=', mappingId)
      .executeTakeFirst()
  }

  async lockAdvancementMapping(mappingId: string) {
    return this.tx
      .selectFrom('officiating_advancement_mappings')
      .selectAll()
      .where('id', '=', mappingId)
      .forUpdate()
      .executeTakeFirst()
  }

  async getAdvancementApplicationsByMatch(matchId: string) {
    return this.tx
      .selectFrom('officiating_advancement_applications')
      .selectAll()
      .where('matchId', '=', matchId)
      .orderBy('appliedAt', 'desc')
      .execute()
  }

  async getAdvancementApplicationByMapping(mappingId: string) {
    return this.tx
      .selectFrom('officiating_advancement_applications')
      .selectAll()
      .where('mappingId', '=', mappingId)
      .executeTakeFirst()
  }

  async getAdvancementApplicationBySourceGroup(groupId: string) {
    return this.tx
      .selectFrom('officiating_advancement_applications')
      .select(['id'])
      .where('sourceGroupId', '=', groupId)
      .executeTakeFirst()
  }

  async getLatestCard(taskId: string) {
    return this.tx
      .selectFrom('officiating_score_cards')
      .selectAll()
      .where('taskId', '=', taskId)
      .orderBy('revision', 'desc')
      .executeTakeFirst()
  }

  async getLatestCardForUser(taskId: string, userId: string) {
    return this.tx
      .selectFrom('officiating_score_cards')
      .selectAll()
      .where('taskId', '=', taskId)
      .where('submittedByUserId', '=', userId)
      .orderBy('revision', 'desc')
      .executeTakeFirst()
  }

  async getActiveCard(taskId: string) {
    return this.tx
      .selectFrom('officiating_score_cards')
      .selectAll()
      .where('taskId', '=', taskId)
      .where('status', '=', 'submitted')
      .orderBy('revision', 'desc')
      .executeTakeFirst()
  }

  async getCardByTaskAndKey(taskId: string, idempotencyKey: string) {
    return this.tx
      .selectFrom('officiating_score_cards')
      .selectAll()
      .where('taskId', '=', taskId)
      .where('idempotencyKey', '=', idempotencyKey)
      .executeTakeFirst()
  }

  async getLatestBattleResult(battleId: string) {
    return this.tx
      .selectFrom('officiating_battle_results')
      .selectAll()
      .where('battleId', '=', battleId)
      .orderBy('version', 'desc')
      .executeTakeFirst()
  }

  async getPublishedResultsOfPhaseGroup(phaseId: string, groupId: string) {
    return this.tx
      .selectFrom('officiating_publications')
      .innerJoin('officiating_battle_results', 'officiating_battle_results.publicationId', 'officiating_publications.id')
      .select([
        'officiating_publications.id as publicationId',
        'officiating_publications.battleId as battleId',
        'officiating_publications.battleSnapshot as battleSnapshot',
        'officiating_publications.ruleConfig as ruleConfig',
        'officiating_publications.status as publicationStatus',
        'officiating_battle_results.id as resultId',
        'officiating_battle_results.version as resultVersion',
        'officiating_battle_results.status as resultStatus',
        'officiating_battle_results.resultJson as resultJson',
        'officiating_battle_results.lockedAt as lockedAt'
      ])
      .where('officiating_publications.phaseId', '=', phaseId)
      .where('officiating_publications.groupId', '=', groupId)
      .where('officiating_publications.status', '=', 'published')
      .orderBy('officiating_publications.battleId')
      .orderBy('officiating_battle_results.version', 'desc')
      .execute()
  }

  async getLatestRankingSnapshot(scopeKey: string) {
    return this.tx
      .selectFrom('officiating_ranking_snapshots')
      .selectAll()
      .where('scopeKey', '=', scopeKey)
      .orderBy('version', 'desc')
      .executeTakeFirst()
  }

  async getRankingSnapshotsForMatch(matchId: string) {
    return this.tx
      .selectFrom('officiating_ranking_snapshots')
      .selectAll()
      .where('matchId', '=', matchId)
      .where('status', '=', 'locked')
      .orderBy('phaseId')
      .orderBy('groupId')
      .orderBy('version', 'desc')
      .execute()
  }

  async getStaffMatches(userId: string) {
    return this.tx
      .selectFrom('officials')
      .innerJoin('matches', 'matches.id', 'officials.matchId')
      .innerJoin('users', 'users.id', 'officials.userId')
      .select([
        'matches.id as matchId',
        'matches.name as matchName',
        'officials.functionType as functionType',
        'officials.tenantId as tenantId'
      ])
      .where('officials.userId', '=', userId)
      .where('officials.functionType', 'in', [OfficialFunctionTypeEnum.JUDGE, OfficialFunctionTypeEnum.HEAD_JUDGE, OfficialFunctionTypeEnum.CHAIR])
      .whereRef('users.role', '=', 'officials.functionType')
      .where('users.isBlocked', '=', false)
      .whereRef('users.tenantId', '=', 'officials.tenantId')
      .execute()
  }

  async getPublicationsOfMatch(matchId: string, tenantId: string) {
    return this.tx
      .selectFrom('officiating_publications')
      .selectAll()
      .where('matchId', '=', matchId)
      .where('tenantId', '=', tenantId)
      .orderBy('createdAt', 'desc')
      .execute()
  }

  async getBattlesForPublicationPicker(phaseId: string) {
    return this.tx
      .selectFrom('battles')
      .select(['id', 'status', 'index', 'type', 'phaseAlias', 'groupId'])
      .where('phaseId', '=', phaseId)
      .orderBy('groupId')
      .orderBy('index')
      .execute()
  }

  async getPhasesOfEvent(eventId: string) {
    return this.tx
      .selectFrom('phases')
      .select(['id', 'name', 'type', 'index', 'schema'])
      .where('eventId', '=', eventId)
      .orderBy('index')
      .execute()
  }

  async getPhaseForTenant(phaseId: string, tenantId: string) {
    return this.tx
      .selectFrom('phases')
      .innerJoin('events', 'events.id', 'phases.eventId')
      .innerJoin('matches', 'matches.id', 'events.matchId')
      .select([
        'phases.id as phaseId',
        'phases.name as phaseName',
        'phases.type as phaseType',
        'events.id as eventId',
        'events.name as eventName',
        'matches.id as matchId',
        'matches.tenantId as tenantId'
      ])
      .where('phases.id', '=', phaseId)
      .where('matches.tenantId', '=', tenantId)
      .executeTakeFirst()
  }

  async getEventsOfMatch(matchId: string, tenantId: string) {
    return this.tx
      .selectFrom('events')
      .innerJoin('matches', 'matches.id', 'events.matchId')
      .select(['events.id', 'events.name', 'events.matchId'])
      .where('events.matchId', '=', matchId)
      .where('matches.tenantId', '=', tenantId)
      .orderBy('events.id')
      .execute()
  }

  async getMatchForTenant(matchId: string, tenantId: string) {
    return this.tx
      .selectFrom('matches')
      .select(['id', 'name', 'tenantId'])
      .where('id', '=', matchId)
      .where('tenantId', '=', tenantId)
      .executeTakeFirst()
  }

  async getEventForTenant(eventId: string, tenantId: string) {
    return this.tx
      .selectFrom('events')
      .innerJoin('matches', 'matches.id', 'events.matchId')
      .select(['events.id', 'events.name', 'events.matchId', 'matches.tenantId'])
      .where('events.id', '=', eventId)
      .where('matches.tenantId', '=', tenantId)
      .executeTakeFirst()
  }

  async getGroupPhaseMeta(groupId: string) {
    return this.tx
      .selectFrom('groups')
      .innerJoin('phases', 'phases.id', 'groups.phaseId')
      .innerJoin('events', 'events.id', 'phases.eventId')
      .innerJoin('matches', 'matches.id', 'events.matchId')
      .select([
        'groups.id as groupId',
        'groups.index as groupIndex',
        'groups.phaseId as phaseId',
        'phases.name as phaseName',
        'phases.type as phaseType',
        'phases.alias as phaseAlias',
        'events.id as eventId',
        'events.name as eventName',
        'matches.id as matchId',
        'matches.tenantId as tenantId'
      ])
      .where('groups.id', '=', groupId)
      .executeTakeFirst()
  }

  async getBattlesOfGroup(phaseId: string, groupId: string) {
    return this.tx
      .selectFrom('battles')
      .select(['id', 'status', 'index', 'type', 'phaseAlias'])
      .where('phaseId', '=', phaseId)
      .where('groupId', '=', groupId)
      .orderBy('index')
      .execute()
  }
}
