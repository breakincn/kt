export const ScreenNotifyRepo = Symbol('ScreenNotifyRepo')

// 事务方法内拿不到 matchId，控制器层在事务返回后按业务主键反查，再推送到对应赛事的房间
export interface ScreenNotifyRepo {
  getMatchIdByTaskId(taskId: string): Promise<string | undefined>
  getMatchIdByPublicationId(publicationId: string): Promise<string | undefined>
  getMatchIdByGroupId(groupId: string): Promise<string | undefined>
  getMatchIdByCorrectionCaseId(caseId: string): Promise<string | undefined>
  getMatchIdByAdvancementMappingId(mappingId: string): Promise<string | undefined>
}
