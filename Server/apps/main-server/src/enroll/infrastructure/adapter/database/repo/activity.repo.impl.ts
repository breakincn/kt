import { json, values } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Activity } from '../../../../domain/model/activity.entity'
import { ActivityRepo } from '../../../../domain/port/activity.repo'
import { ActivityMapper } from '../mapper/activity.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class ActivityRepoImpl implements ActivityRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async save(activity: Activity): Promise<void> {
    const activityPO = ActivityMapper.toPO(activity)
    activityPO.requirement = json(activityPO.requirement) as any
    activityPO.inputFields = json(activityPO.inputFields) as any
    activityPO.uploadFields = json(activityPO.uploadFields) as any
    activityPO.payment = json(activityPO.payment) as any
    await this.txHost.tx
      .insertInto('activities')
      .values([activityPO])
      .onDuplicateKeyUpdate((eb) => ({
        maxNumOfApps: values(eb.ref('maxNumOfApps')),
        requirement: values(eb.ref('requirement')),
        registrationStartFrom: values(eb.ref('activities.registrationStartFrom')),
        registrationEndAt: values(eb.ref('registrationEndAt')),
        checkInStartFrom: values(eb.ref('checkInStartFrom')),
        checkInEndAt: values(eb.ref('checkInEndAt')),
        inputFields: values(eb.ref('inputFields')),
        uploadFields: values(eb.ref('uploadFields')),
        payment: values(eb.ref('payment')),
        remark: values(eb.ref('remark'))
      }))
      .execute()
  }

  async getActivityById(id: string): Promise<Activity | undefined> {
    const query = this.txHost.tx.selectFrom('activities').selectAll().where('id', '=', id)
    const activity = await query.executeTakeFirst()
    if (activity) {
      return ActivityMapper.toEntity(activity)
    }
  }

  async getActivityByIdAndTenantId(id: string, tenantId: string): Promise<Activity | undefined> {
    const query = this.txHost.tx
      .selectFrom('activities')
      .selectAll()
      .where('id', '=', id)
      .where('tenantId', '=', tenantId)
    const activity = await query.executeTakeFirst()
    if (activity) {
      return ActivityMapper.toEntity(activity)
    }
  }

  async getActivityByEventId(eventId: string): Promise<Activity | undefined> {
    const query = this.txHost.tx.selectFrom('activities').selectAll().where('eventId', '=', eventId)
    const activity = await query.executeTakeFirst()
    if (activity) {
      return ActivityMapper.toEntity(activity)
    }
  }
}
