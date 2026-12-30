export const ApplicationQueryRepo = Symbol('ApplicationQueryRepo')

export interface ApplicationQueryRepo {
  getApplicationsSubmitByUser(userId: string): Promise<any>
  getApplicationsHasUser(userId: string): Promise<any>
  getApplicationsByActivityId(activityId: string): Promise<any>
  getApplicationById(applicationId: string): Promise<any>
}
