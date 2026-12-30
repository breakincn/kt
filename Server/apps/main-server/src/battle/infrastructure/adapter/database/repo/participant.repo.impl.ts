import { Event } from '../../../../../manage/domain/model/event.entity'
import { AthleteMapper } from '../../../../../manage/infrastructure/adapter/database/mapper/athlete.mapper'
import { json, values } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Participant } from '../../../../domain/model/participant.entity'
import { ParticipantRepo } from '../../../../domain/repo/participant.repo'
import { ParticipantMapper } from '../mapper/participant.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

@Injectable()
export class ParticipantRepoImpl implements ParticipantRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async save(participants: Participant[]): Promise<void> {
    const participantPOs = participants.map(ParticipantMapper.toPO)
    participantPOs.forEach((p) => {
      p.athletes = json(p.athletes) as any
    })
    await this.txHost.tx
      .insertInto('participants')
      .values(participantPOs)
      .onDuplicateKeyUpdate((eb) => ({
        name: values(eb.ref('name')),
        bibNo: values(eb.ref('bibNo')),
        isExempt: values(eb.ref('isExempt')),
        initialRank: values(eb.ref('initialRank')),
        type: values(eb.ref('type')),
        representId: values(eb.ref('representId')),
        eventId: values(eb.ref('eventId')),
        athletes: values(eb.ref('athletes'))
      }))
      .execute()
  }

  public async getParticipantById(participantId: string): Promise<Participant | undefined> {
    const participantPO = await this.txHost.tx
      .selectFrom('participants')
      .selectAll()
      .where('id', '=', participantId)
      .executeTakeFirst()
    if (!participantPO) return undefined
    const athletes = await this.getAthletesByAthleteIds(participantPO.athletes)
    return ParticipantMapper.toEntity(participantPO, athletes)
  }

  public async getParticipantsByIds(participantIds: string[]) {
    const participantPOs = await this.txHost.tx
      .selectFrom('participants')
      .selectAll()
      .where('id', 'in', participantIds.length === 0 ? [''] : participantIds)
      .execute()
    const athleteIds = participantPOs.flatMap((p) => p.athletes)
    const allAthletes = await this.getAthletesByAthleteIds(athleteIds)
    const participants = participantPOs.map((po) => {
      const athletes = allAthletes.filter((a) => po.athletes.includes(a.id.value))
      return ParticipantMapper.toEntity(po, athletes)
    })
    return participants
  }

  public async getParticipantsByEvent(event: Event): Promise<Participant[]> {
    const participantPOs = await this.txHost.tx
      .selectFrom('participants')
      .selectAll()
      .where('eventId', '=', event.id.value)
      .execute()
    const athleteIds = participantPOs.flatMap((p) => p.athletes)
    const allAthletes = await this.getAthletesByAthleteIds(athleteIds)
    const participants = participantPOs.map((po) => {
      const athletes = allAthletes.filter((a) => po.athletes.includes(a.id.value))
      return ParticipantMapper.toEntity(po, athletes)
    })
    return participants
  }

  private async getAthletesByAthleteIds(athleteIds: string[]) {
    const athletePOs = await this.txHost.tx
      .selectFrom('athletes')
      .selectAll()
      .where('id', 'in', athleteIds.length === 0 ? [''] : athleteIds)
      .execute()
    return athletePOs.map((po) => AthleteMapper.toEntity(po))
  }
}
