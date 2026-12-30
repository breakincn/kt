import { ActivityQuery } from '../query-type'

export const ActivityQueryRepo = Symbol('ActivityQueryRepo')
export interface ActivityQueryRepo {
  getActivityById(activityId: string): Promise<ActivityQuery | undefined>
  getActivitiesThroughMatchId(
    matchId: string
  ): Promise<Omit<ActivityQuery, 'eventId' | 'tenantId' | 'createdAt' | 'updatedAt'>[]>
}
