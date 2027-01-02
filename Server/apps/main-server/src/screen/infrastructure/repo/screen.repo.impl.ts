import { RunningStatusEnum } from '../../../battle/type/running-status.enum'
import { MyKyselyAdapter } from '../../../shared/schemas/kysely'
import { ScreenBoardInfo, ScreenDisplayState, ScreenRepo } from './screen.repo'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class ScreenRepoImpl implements ScreenRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async resolveBoard(matchId: string, code: string): Promise<ScreenBoardInfo | undefined> {
    return this.txHost.tx
      .selectFrom('boards')
      .innerJoin('arenas', 'arenas.id', 'boards.arenaId')
      .innerJoin('matches', 'matches.id', 'arenas.matchId')
      .select([
        'boards.id as boardId',
        'boards.name as boardName',
        'boards.arenaId as arenaId',
        'matches.id as matchId',
        'matches.tenantId as tenantId'
      ])
      .where('matches.id', '=', matchId)
      .where('boards.code', '=', code)
      .executeTakeFirst()
  }

  public async getDisplay(boardId: string): Promise<ScreenDisplayState | undefined> {
    const row = await this.txHost.tx
      .selectFrom('board_displays')
      .selectAll()
      .where('boardId', '=', boardId)
      .executeTakeFirst()
    if (!row) return undefined
    return {
      boardId: row.boardId,
      matchId: row.matchId,
      category: row.category,
      kind: row.kind,
      params: (row.params ?? {}) as Record<string, unknown>,
      revision: row.revision,
      updatedAt: row.updatedAt
    }
  }

  public async getMatchVisual(matchId: string): Promise<Record<string, any> | undefined> {
    return this.txHost.tx
      .selectFrom('matches')
      .leftJoin('seasons', 'seasons.id', 'matches.seasonId')
      .select([
        'matches.id as matchId',
        'matches.name as matchName',
        'matches.visualPath as matchVisualPath',
        'matches.competitionStartFrom',
        'matches.competitionEndAt',
        'seasons.id as seasonId',
        'seasons.name as seasonName',
        'seasons.logoPath as seasonLogoPath',
        'seasons.visualPath as seasonVisualPath'
      ])
      .where('matches.id', '=', matchId)
      .executeTakeFirst()
  }

  public async getRunningOrder(matchId: string): Promise<Record<string, any>[]> {
    return this.txHost.tx
      .selectFrom('units')
      .leftJoin('sections', 'sections.unitId', 'units.id')
      .leftJoin('phases', 'phases.id', 'sections.phaseId')
      .leftJoin('events', 'events.id', 'phases.eventId')
      .select([
        'units.id as unitId',
        'units.index as unitIndex',
        'units.status as unitStatus',
        'units.expectedStartFrom',
        'units.expectedEndAt',
        'units.actualStartFrom',
        'units.actualEndAt',
        'units.arenaSchema',
        'sections.id as sectionId',
        'sections.index as sectionIndex',
        'sections.cypher',
        'sections.alias as sectionAlias',
        'phases.id as phaseId',
        'phases.name as phaseName',
        'phases.type as phaseType',
        'phases.alias as phaseAlias',
        'phases.status as phaseStatus',
        'events.id as eventId',
        'events.name as eventName'
      ])
      .where('units.matchId', '=', matchId)
      .orderBy('units.index', 'asc')
      .orderBy('sections.index', 'asc')
      .execute()
  }

  public async getLiveBattle(matchId: string, battleId?: string): Promise<Record<string, any> | undefined> {
    const targetBattleId = battleId ?? (await this.findRunningBattleId(matchId))
    if (!targetBattleId) return undefined

    const publication = await this.txHost.tx
      .selectFrom('officiating_publications')
      .select(['id as publicationId', 'battleId', 'battleSnapshot', 'status as publicationStatus', 'publishedAt'])
      .where('matchId', '=', matchId)
      .where('battleId', '=', targetBattleId)
      .orderBy('version', 'desc')
      .executeTakeFirst()
    if (!publication) return undefined

    const referees = await this.txHost.tx
      .selectFrom('referees')
      .select(['id', 'officialId', 'index', 'name', 'avatar'])
      .where('battleId', '=', targetBattleId)
      .orderBy('index', 'asc')
      .execute()

    const tasks = await this.txHost.tx
      .selectFrom('officiating_tasks')
      .select(['id', 'judgeName', 'status', 'currentRevision', 'isAbsent'])
      .where('publicationId', '=', publication.publicationId)
      .execute()

    return { ...publication, referees, tasks }
  }

  public async getScoreSheet(matchId: string, battleId?: string): Promise<Record<string, any> | undefined> {
    const targetBattleId = battleId ?? (await this.findRunningBattleId(matchId))
    if (!targetBattleId) return undefined

    const result = await this.txHost.tx
      .selectFrom('officiating_battle_results')
      .innerJoin('officiating_publications', 'officiating_publications.id', 'officiating_battle_results.publicationId')
      .select([
        'officiating_battle_results.battleId',
        'officiating_battle_results.version',
        'officiating_battle_results.status',
        'officiating_battle_results.resultJson',
        'officiating_battle_results.blockersJson',
        'officiating_battle_results.confirmedAt',
        'officiating_battle_results.lockedAt',
        'officiating_publications.battleSnapshot'
      ])
      .where('officiating_publications.matchId', '=', matchId)
      .where('officiating_battle_results.battleId', '=', targetBattleId)
      .orderBy('officiating_battle_results.version', 'desc')
      .executeTakeFirst()
    return result
  }

  public async getRankings(matchId: string, phaseId?: string, groupId?: string): Promise<Record<string, any>[]> {
    let query = this.txHost.tx
      .selectFrom('officiating_ranking_snapshots')
      .select([
        'id',
        'phaseId',
        'groupId',
        'scopeKey',
        'version',
        'status',
        'rowsJson',
        'blockersJson',
        'confirmedAt',
        'lockedAt'
      ])
      .where('matchId', '=', matchId)

    if (phaseId) query = query.where('phaseId', '=', phaseId)
    if (groupId) query = query.where('groupId', '=', groupId)

    const rows = await query.orderBy('scopeKey', 'asc').orderBy('version', 'desc').execute()

    // 每个 scopeKey 只保留最新版
    const latestByScope = new Map<string, Record<string, any>>()
    for (const row of rows) {
      if (!latestByScope.has(row.scopeKey)) latestByScope.set(row.scopeKey, row)
    }
    return [...latestByScope.values()]
  }

  // 未指定对战时回退到当前进行中的对战，控制台不选也能显示
  private async findRunningBattleId(matchId: string): Promise<string | undefined> {
    const row = await this.txHost.tx
      .selectFrom('battles')
      .innerJoin('phases', 'phases.id', 'battles.phaseId')
      .innerJoin('events', 'events.id', 'phases.eventId')
      .select('battles.id as battleId')
      .where('events.matchId', '=', matchId)
      .where('battles.status', '=', RunningStatusEnum.RUNNING)
      .orderBy('battles.index', 'asc')
      .executeTakeFirst()
    return row?.battleId
  }
}
