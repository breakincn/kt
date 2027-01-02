import { MatchRepo } from '../../../manage/domain/port/match.repo'
import { BoardDisplayService } from '../../../screen/application/service/board-display.service'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { BoardBroadcaster } from '../../../socket/events/board-broadcaster'
import { BoardFactory } from '../../domain/factory/board.factory'
import { ArenaStatus } from '../../domain/model/arena/arena-status.vo'
import { Arena } from '../../domain/model/arena/arena.entity'
import { Board } from '../../domain/model/arena/board.entity'
import { ArenaRepo } from '../../domain/repo/arena.repo'
import { BoardRepo } from '../../domain/repo/board.repo'
import { ArenaStatusEnum } from '../../type/arena-status.enum'
import { BadRequestException, Inject, Injectable } from '@nestjs/common'

@Injectable()
export class ArenaService {
  constructor(
    @Inject(MatchRepo) private readonly matchRepo: MatchRepo,
    @Inject(ArenaRepo) private readonly arenaRepo: ArenaRepo,
    @Inject(BoardRepo) private readonly boardRepo: BoardRepo,
    private readonly boardFactory: BoardFactory,
    private readonly boardDisplayService: BoardDisplayService,
    private readonly boardBroadcaster: BoardBroadcaster
  ) {}

  public async createArena(matchId: string) {
    const match = await this.matchRepo.getMatchById(matchId)
    if (!match) throw new Error('match not found')
    const arena = new Arena({
      id: ID.generate(),
      status: new ArenaStatus(ArenaStatusEnum.FREE),
      matchId: new ID(matchId),
      unitId: null,
      boards: [],
      cyphers: []
    })
    await this.arenaRepo.save(arena)
    return arena
  }

  public async getArena(tenantId: string, matchId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new NoPermissionToAccessResourceException()
    return this.getOrCreateArena(matchId)
  }

  public async addBoard(tenantId: string, matchId: string, name: string) {
    if (!name?.trim()) throw new BadRequestException('屏幕名称不能为空')
    const arena = await this.getArenaOfTenant(tenantId, matchId)
    // 旧实现把 matchId 当 arenaId 传给工厂，屏幕会挂到不存在的 arena 上，永远查不回来
    const board = await this.boardFactory.create(name.trim(), arena.id.value)
    try {
      arena.addBoard(board)
    } catch (error) {
      throw new BadRequestException((error as Error).message)
    }
    await this.arenaRepo.save(arena)
    return board
  }

  public async updateBoard(tenantId: string, matchId: string, boardId: string, name: string) {
    if (!name?.trim()) throw new BadRequestException('屏幕名称不能为空')
    const arena = await this.getArenaOfTenant(tenantId, matchId)
    try {
      arena.updateBoard(boardId, name.trim())
    } catch (error) {
      throw new BadRequestException((error as Error).message)
    }
    await this.arenaRepo.save(arena)
  }

  public async deleteBoard(tenantId: string, matchId: string, boardId: string) {
    const arena = await this.getArenaOfTenant(tenantId, matchId)
    let board: Board
    try {
      board = arena.getBoard(boardId)
    } catch (error) {
      throw new BadRequestException((error as Error).message)
    }
    arena.deleteBoard(board)
    await this.arenaRepo.save(arena)
    // 落库之后再通知，屏幕收到后停止展示
    this.boardBroadcaster.resetBoard(matchId, boardId)
  }

  public async getBoards(tenantId: string, matchId: string) {
    const arena = await this.getArenaOfTenant(tenantId, matchId)
    const boards = await this.boardRepo.getBoardsByArenaId(arena.id.value)
    const displays = await this.boardDisplayService.getDisplays(boards.map((board) => board.id.value))
    return boards.map((board) => ({
      id: board.id.value,
      name: board.name.content,
      code: board.code.content,
      display: displays[board.id.value] ?? null
    }))
  }

  private async getArenaOfTenant(tenantId: string, matchId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new NoPermissionToAccessResourceException()
    return this.getOrCreateArena(matchId)
  }

  /**
   * 场地由 MatchCreatedEvent 异步创建，历史赛事可能没有场地记录；
   * 缺失时补建，避免后台「屏幕管理」直接报错。
   */
  private async getOrCreateArena(matchId: string): Promise<Arena> {
    const arena = await this.arenaRepo.getArenaByMatchId(matchId)
    if (arena) return arena
    return this.createArena(matchId)
  }
}
