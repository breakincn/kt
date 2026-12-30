import { Moment } from '../model/moment.entity'

export const MomentRepo = Symbol('MomentRepo')

export interface MomentRepo {
  save(moments: Moment[]): Promise<void>
  deleteMomentsByIdsAndTenantId(momentIds: string[], tenantId: string): Promise<void>
  getMomentById(momentId: string): Promise<Moment | undefined>
  getMomentByIdAndTenantId(momentId: string, tenantId: string): Promise<Moment | undefined>
}
