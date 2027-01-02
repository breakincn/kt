import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { BoardBroadcaster } from '../../../socket/events/board-broadcaster'
import { BoardDisplayParams, BoardDisplayRepo } from '../../infrastructure/repo/board-display.repo'
import { BoardDisplayBodyDTO } from '../../presentation/dto/board-display.body.dto'
import { Inject, Injectable, NotFoundException } from '@nestjs/common'

@Injectable()
export class BoardDisplayService {
  constructor(
    @Inject(BoardDisplayRepo) private readonly boardDisplayRepo: BoardDisplayRepo,
    private readonly boardBroadcaster: BoardBroadcaster
  ) {}

  public async setDisplay(
    tenantId: string,
    matchId: string,
    boardId: string,
    dto: BoardDisplayBodyDTO,
    userId: string
  ) {
    const match = await this.boardDisplayRepo.getMatchTenant(matchId)
    if (!match || match.tenantId !== tenantId) throw new NoPermissionToAccessResourceException()

    const board = await this.boardDisplayRepo.getBoardInMatch(boardId, matchId)
    if (!board) throw new NotFoundException()

    const params: BoardDisplayParams = {}
    const input = dto.params
    if (input?.welcomeIndex !== undefined) params.welcomeIndex = input.welcomeIndex
    if (input?.phaseId) params.phaseId = input.phaseId
    if (input?.groupId) params.groupId = input.groupId
    if (input?.battleId) params.battleId = input.battleId

    const { revision } = await this.boardDisplayRepo.saveDisplay({
      boardId,
      tenantId,
      matchId,
      category: dto.category,
      kind: dto.kind,
      params,
      updatedBy: userId
    })

    // 落库之后再推，屏幕收到后回查公开接口取数
    this.boardBroadcaster.emitDisplayChanged(matchId, {
      boardId,
      category: dto.category,
      kind: dto.kind,
      params: params as Record<string, unknown>,
      revision,
      at: new Date().toISOString()
    })

    return { boardId, category: dto.category, kind: dto.kind, params, revision }
  }

  public async getDisplays(boardIds: string[]) {
    const entries = await Promise.all(
      boardIds.map(async (boardId) => [boardId, await this.boardDisplayRepo.getDisplay(boardId)] as const)
    )
    const displays: Record<string, { category: string; kind: string; params: BoardDisplayParams; revision: number }> =
      {}
    for (const [boardId, display] of entries) {
      if (display) displays[boardId] = display
    }
    return displays
  }
}
