import { BoardBroadcaster } from '../../../socket/events/board-broadcaster'
import { ScreenNotifyRepo } from '../../infrastructure/repo/screen-notify.repo'
import { Inject, Injectable, Logger } from '@nestjs/common'

/**
 * 推送统一走这里，且只能在事务方法返回之后调用：
 * 事务内推送会让屏幕在回滚后仍然刷新，也可能早于提交完成而读到旧数据。
 */
@Injectable()
export class ScreenNotifyService {
  private readonly logger = new Logger(ScreenNotifyService.name)

  constructor(
    @Inject(ScreenNotifyRepo) private readonly notifyRepo: ScreenNotifyRepo,
    private readonly boardBroadcaster: BoardBroadcaster
  ) {}

  public async notifyByTaskId(taskId: string, kind: string) {
    await this.emit(await this.notifyRepo.getMatchIdByTaskId(taskId), kind)
  }

  public async notifyByPublicationId(publicationId: string, kind: string) {
    await this.emit(await this.notifyRepo.getMatchIdByPublicationId(publicationId), kind)
  }

  public async notifyByGroupId(groupId: string, kind: string) {
    await this.emit(await this.notifyRepo.getMatchIdByGroupId(groupId), kind)
  }

  public async notifyByCorrectionCaseId(caseId: string, kind: string) {
    await this.emit(await this.notifyRepo.getMatchIdByCorrectionCaseId(caseId), kind)
  }

  public async notifyByAdvancementMappingId(mappingId: string, kind: string) {
    await this.emit(await this.notifyRepo.getMatchIdByAdvancementMappingId(mappingId), kind)
  }

  public notifyMatch(matchId: string, kind: string) {
    this.boardBroadcaster.emitContentUpdated(matchId, { kind })
  }

  // 推送失败不能影响主流程，只记日志
  private async emit(matchId: string | undefined, kind: string) {
    if (!matchId) {
      this.logger.warn(`skip screen notify: match not found for kind=${kind}`)
      return
    }
    try {
      this.boardBroadcaster.emitContentUpdated(matchId, { kind })
    } catch (error) {
      this.logger.error(`screen notify failed: ${(error as Error).message}`)
    }
  }
}
