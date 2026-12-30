import { Activity } from '../model/activity.entity'

export const ActivityRepo = Symbol('ActivityRepo')
export interface ActivityRepo {
  save(Activity: Activity): Promise<void>
  getActivityById(activityId: string): Promise<Activity | undefined>
  getActivityByIdAndTenantId(activityId: string, tenantId: string): Promise<Activity | undefined>
  getActivityByEventId(eventId: string): Promise<Activity | undefined>
}
