import { values } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Athlete } from '../../../../domain/model/athlete.entity'
import { AthleteRepo } from '../../../../domain/port/athlete.repo'
import { AthleteMapper } from '../mapper/athlete.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class AthleteRepoImpl implements AthleteRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  async getAthleteByUserId(userId: string): Promise<Athlete | undefined> {
    const athletePO = await this.txHost.tx
      .selectFrom('athletes')
      .selectAll()
      .where('userId', '=', userId)
      .executeTakeFirst()
    if (athletePO) {
      return AthleteMapper.toEntity(athletePO)
    }
  }

  async getAthletesByIds(ids: string[]): Promise<Athlete[]> {
    const athletesPOs = await this.txHost.tx.selectFrom('athletes').selectAll().where('id', 'in', ids).execute()
    return athletesPOs.map(AthleteMapper.toEntity)
  }

  async save(athlete: Athlete): Promise<void> {
    const athletePO = AthleteMapper.toPO(athlete)
    await this.txHost.tx.insertInto('athletes').values(athletePO).onDuplicateKeyUpdate(athletePO).execute()
  }

  async saveM(athletes: Athlete[]): Promise<void> {
    const athletePOs = athletes.map(AthleteMapper.toPO)
    await this.txHost.tx
      .insertInto('athletes')
      .values(athletePOs)
      .onDuplicateKeyUpdate((eb) => ({
        nickname: values(eb.ref('nickname')),
        clubName: values(eb.ref('clubName')),
        country: values(eb.ref('country')),
        artPhotoPath: values(eb.ref('artPhotoPath')),
        userId: values(eb.ref('userId'))
      }))
      .execute()
  }
}
