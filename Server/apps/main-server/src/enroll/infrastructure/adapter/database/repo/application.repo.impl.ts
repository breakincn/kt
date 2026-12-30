import { json, values } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Application } from '../../../../domain/model/application.entity'
import { ApplicationRepo } from '../../../../domain/port/application.repo'
import { ApplicationMapper } from '../mapper/application.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class ApplicationRepoImpl implements ApplicationRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async save(applications: Application[]): Promise<void> {
    const applicationPOs = applications.map(ApplicationMapper.toPO)
    applicationPOs.forEach((app) => {
      app.profiles = json(app.profiles) as any
    })
    await this.txHost.tx
      .insertInto('applications')
      .values(applicationPOs)
      .onDuplicateKeyUpdate((eb) => ({
        state: values(eb.ref('state')),
        type: values(eb.ref('type')),
        bibNo: values(eb.ref('bibNo')),
        userId: values(eb.ref('userId')),
        activityId: values(eb.ref('activityId')),
        name: values(eb.ref('name')),
        phone: values(eb.ref('phone')),
        representId: values(eb.ref('representId')),
        profiles: values(eb.ref('profiles'))
      }))
      .execute()
  }

  async countApplicationsByActivityId(activityId: string): Promise<number> {
    const sql = this.txHost.tx
      .selectFrom('applications')
      .select((eb) => [eb.fn.countAll<number>().as('count')])
      .where('activityId', '=', activityId)
    const count = (await sql.executeTakeFirstOrThrow()).count
    return count
  }

  async getApplicationById(applicationId: string): Promise<Application | undefined> {
    const sql = this.txHost.tx.selectFrom('applications').selectAll().where('id', '=', applicationId)
    const application = await sql.executeTakeFirst()
    if (application) {
      return ApplicationMapper.toEntity(application)
    }
  }

  async getApplicationByUserIdAndActivityId(userId: string, activityId: string): Promise<Application | undefined> {
    const sql = this.txHost.tx
      .selectFrom('applications')
      .selectAll()
      .where('userId', '=', userId)
      .where('activityId', '=', activityId)
    const application = await sql.executeTakeFirst()
    if (application) {
      return ApplicationMapper.toEntity(application)
    }
  }

  async getLockedApplicationsByActivityId(activityId: string): Promise<Application[]> {
    const sql = this.txHost.tx.selectFrom('applications').selectAll().forUpdate().where('activityId', '=', activityId)
    const applications = await sql.execute()
    return applications.map(ApplicationMapper.toEntity)
  }

  async getLockedApplicationsByIds(ids: string[]): Promise<Application[]> {
    const sql = this.txHost.tx.selectFrom('applications').selectAll().forUpdate().where('id', 'in', ids)
    const applications = await sql.execute()
    return applications.map(ApplicationMapper.toEntity)
  }
}
