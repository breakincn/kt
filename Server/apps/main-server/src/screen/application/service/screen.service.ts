import { BoardDisplayCategoryEnum } from '../../../battle/type/board-display-category.enum'
import { BoardDisplayKindEnum } from '../../../battle/type/board-display-kind.enum'
import { Photo } from '../../../shared/ddd/value-objects/photo.vo'
import { ScreenBoardInfo, ScreenRepo } from '../../infrastructure/repo/screen.repo'
import { Inject, Injectable, NotFoundException } from '@nestjs/common'

@Injectable()
export class ScreenService {
  constructor(@Inject(ScreenRepo) private readonly screenRepo: ScreenRepo) {}

  public async getState(matchId: string, code: string) {
    const board = await this.resolveBoard(matchId, code)
    const display = await this.screenRepo.getDisplay(board.boardId)
    return {
      boardId: board.boardId,
      boardName: board.boardName,
      matchId: board.matchId,
      arenaId: board.arenaId,
      category: display?.category ?? BoardDisplayCategoryEnum.LIVE,
      kind: display?.kind ?? BoardDisplayKindEnum.STANDBY,
      params: display?.params ?? {},
      revision: display?.revision ?? 0,
      updatedAt: display?.updatedAt ?? null
    }
  }

  // 内容按库里存的显示状态取，不接受客户端传 kind/params，避免两处状态不一致
  public async getContent(matchId: string, code: string) {
    const board = await this.resolveBoard(matchId, code)
    const display = await this.screenRepo.getDisplay(board.boardId)
    const kind = (display?.kind ?? BoardDisplayKindEnum.STANDBY) as BoardDisplayKindEnum
    const params = display?.params ?? {}

    return {
      boardId: board.boardId,
      revision: display?.revision ?? 0,
      kind,
      params,
      data: await this.loadContent(board.matchId, kind, params)
    }
  }

  private async loadContent(matchId: string, kind: BoardDisplayKindEnum, params: Record<string, unknown>) {
    switch (kind) {
      case BoardDisplayKindEnum.STANDBY:
      case BoardDisplayKindEnum.WELCOME:
        return this.getVisual(matchId)
      case BoardDisplayKindEnum.RUNNING_ORDER:
        return this.getRunningOrder(matchId)
      case BoardDisplayKindEnum.LIVE_BATTLE:
        return this.screenRepo.getLiveBattle(matchId, params.battleId as string | undefined)
      case BoardDisplayKindEnum.SCORE_SHEET:
        return this.screenRepo.getScoreSheet(matchId, params.battleId as string | undefined)
      case BoardDisplayKindEnum.RANKING:
        return this.screenRepo.getRankings(
          matchId,
          params.phaseId as string | undefined,
          params.groupId as string | undefined
        )
      default:
        return null
    }
  }

  private async getVisual(matchId: string) {
    const row = await this.screenRepo.getMatchVisual(matchId)
    if (!row) return null
    // 赛事自身没有宣传图时回退到赛季，与后台列表取值口径一致
    const visualPath = row.matchVisualPath || row.seasonVisualPath
    return {
      matchId: row.matchId,
      matchName: row.matchName,
      visual: visualPath ? Photo.fullUrl(visualPath) : null,
      seasonId: row.seasonId ?? null,
      seasonName: row.seasonName ?? null,
      seasonLogo: row.seasonLogoPath ? Photo.fullUrl(row.seasonLogoPath) : null,
      competitionStartFrom: row.competitionStartFrom,
      competitionEndAt: row.competitionEndAt
    }
  }

  private async getRunningOrder(matchId: string) {
    const rows = await this.screenRepo.getRunningOrder(matchId)
    const units = new Map<string, Record<string, any>>()
    for (const row of rows) {
      let unit = units.get(row.unitId)
      if (!unit) {
        unit = {
          unitId: row.unitId,
          index: row.unitIndex,
          status: row.unitStatus,
          expectedStartFrom: row.expectedStartFrom,
          expectedEndAt: row.expectedEndAt,
          actualStartFrom: row.actualStartFrom,
          actualEndAt: row.actualEndAt,
          arenaSchema: row.arenaSchema ?? null,
          sections: []
        }
        units.set(row.unitId, unit)
      }
      if (row.sectionId) {
        unit.sections.push({
          sectionId: row.sectionId,
          index: row.sectionIndex,
          cypher: row.cypher,
          alias: row.sectionAlias,
          phaseId: row.phaseId,
          phaseName: row.phaseName,
          phaseType: row.phaseType,
          phaseAlias: row.phaseAlias,
          phaseStatus: row.phaseStatus,
          eventId: row.eventId,
          eventName: row.eventName
        })
      }
    }
    return [...units.values()]
  }

  // 屏幕编码 + 赛事标识双条件定位，查不到一律 404，不区分「不存在」与「无权」以免探测
  private async resolveBoard(matchId: string, code: string): Promise<ScreenBoardInfo> {
    if (typeof matchId !== 'string' || typeof code !== 'string' || !matchId || !code) throw new NotFoundException()
    const board = await this.screenRepo.resolveBoard(matchId, code)
    if (!board) throw new NotFoundException()
    return board
  }
}
