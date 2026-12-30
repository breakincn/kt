import { MatchRepo } from '../../../manage/domain/port/match.repo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { BoardFactory } from '../../domain/factory/board.factory'
import { ArenaStatus } from '../../domain/model/arena/arena-status.vo'
import { Arena } from '../../domain/model/arena/arena.entity'
import { ArenaRepo } from '../../domain/repo/arena.repo'
import { BoardRepo } from '../../domain/repo/board.repo'
import { ArenaStatusEnum } from '../../type/arena-status.enum'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class ArenaService {
  constructor(
    @Inject(MatchRepo) private readonly matchRepo: MatchRepo,
    @Inject(ArenaRepo) private readonly arenaRepo: ArenaRepo,
    @Inject(BoardRepo) private readonly boardRepo: BoardRepo,
    // private readonly socketPushGateway: SocketPushGateway,
    private readonly boardFactory: BoardFactory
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
  }

  public async getArena(tenantId: string, matchId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new Error('match not found')
    const arena = await this.arenaRepo.getArenaByMatchId(matchId)
    if (!arena) throw new Error('arena not found')
    return arena
  }

  public async addBoard(tenantId: string, matchId: string, name: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new Error('match not found')
    const arena = await this.arenaRepo.getArenaByMatchId(matchId)
    if (!arena) throw new Error('arena not found')
    const board = await this.boardFactory.create(name, matchId)
    arena.addBoard(board)
    await this.arenaRepo.save(arena)
    // await this.socketPushGateway.addBoard(arena, board)
  }

  public async updateBoard(tenantId: string, matchId: string, boardId: string, name: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new Error('match not found')
    const arena = await this.arenaRepo.getArenaByMatchId(matchId)
    if (!arena) throw new Error('arena not found')
    arena.updateBoard(boardId, name)
    await this.arenaRepo.save(arena)
    // const board = arena.getBoard(boardId)
    // await this.socketPushGateway.updateBoard(arena, board)
  }

  public async deleteBoard(tenantId: string, matchId: string, boardId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new Error('match not found')
    const arena = await this.arenaRepo.getArenaByMatchId(matchId)
    if (!arena) throw new Error('arena not found')
    const board = arena.getBoard(boardId)
    arena.deleteBoard(board)
    await this.arenaRepo.save(arena)
    // await this.socketPushGateway.deleteBoard(arena, board)
  }

  public async getBoards(tenantId: string, matchId: string) {
    const match = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!match) throw new Error('match not found')
    const arena = await this.arenaRepo.getArenaByMatchId(matchId)
    if (!arena) throw new Error('arena not found')
    const boards = await this.boardRepo.getBoardsByArenaId(arena.id.value)
    return boards
  }
}
