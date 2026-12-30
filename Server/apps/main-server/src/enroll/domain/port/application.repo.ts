import { Application } from '../model/application.entity'

export const ApplicationRepo = Symbol('ApplicationRepo')
export interface ApplicationRepo {
  save(applications: Application[]): Promise<void>
  countApplicationsByActivityId(activityId: string): Promise<number>
  getApplicationById(applicationId: string): Promise<Application | undefined>
  getApplicationByUserIdAndActivityId(
    userId: string,
    activityId: string
  ): Promise<Application | undefined>
  getLockedApplicationsByActivityId(activityId: string): Promise<Application[]>
  getLockedApplicationsByIds(ids: string[]): Promise<Application[]>
}
