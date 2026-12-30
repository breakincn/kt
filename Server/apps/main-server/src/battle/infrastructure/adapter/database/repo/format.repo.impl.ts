import { Event } from '../../../../../manage/domain/model/event.entity'
import { Match } from '../../../../../manage/domain/model/match.entity'
import { EventMapper } from '../../../../../manage/infrastructure/adapter/database/mapper/event.mapper'
import { json, values } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Format } from '../../../../domain/model/phase/format.entity'
import { FormatRepo } from '../../../../domain/repo/format.repo'
import { FormatMapper } from '../mapper/format.mapper'
import { PhaseMapper } from '../mapper/phase.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import _ from 'lodash'

@Injectable()
export class FormatRepoImpl implements FormatRepo {
  constructor(private readonly txHost: TransactionHost<MyKyselyAdapter>) {}

  public async getFormatByEvent(event: Event): Promise<Format | undefined> {
    const formatPO = await this.getFormatPOByEventId(event.id.value)
    if (!formatPO) return undefined
    const phasesPO = await this.getPhasesPOByFormatId(formatPO.id)
    return FormatMapper.toEntity(event, formatPO, phasesPO)
  }

  public async getFormatByEventId(eventId: string): Promise<Format | undefined> {
    const event = await this.getEventByEventId(eventId)
    if (!event) throw new Error('event not found')
    const formatPO = await this.getFormatPOByEventId(eventId)
    if (!formatPO) return undefined
    const phasesPO = await this.getPhasesPOByFormatId(formatPO.id)
    return FormatMapper.toEntity(event, formatPO, phasesPO)
  }

  public async getFormatsThroughMatch(match: Match): Promise<Format[]> {
    const eventPOs = await this.txHost.tx
      .selectFrom('events')
      .selectAll()
      .where('matchId', '=', match.id.value)
      .execute()
    const events = eventPOs.map(EventMapper.toEntity)

    const formats = await Promise.all(
      events.map(async (event) => {
        const formatPO = await this.getFormatPOByEventId(event.id.value)
        if (!formatPO) return undefined
        const phasesPO = await this.getPhasesPOByFormatId(formatPO.id)
        return FormatMapper.toEntity(event, formatPO, phasesPO)
      })
    )
    return _.compact(formats)
  }

  public async save(format: Format): Promise<void> {
    const formatPO = FormatMapper.toPO(format)
    await this.txHost.tx.insertInto('formats').values(formatPO).onDuplicateKeyUpdate(formatPO).execute()
    await this.savePhases(format)
  }

  private async getEventByEventId(eventId: string) {
    const eventPO = await this.txHost.tx.selectFrom('events').selectAll().where('id', '=', eventId).executeTakeFirst()
    if (!eventPO) return undefined
    return EventMapper.toEntity(eventPO)
  }

  private async getFormatPOByEventId(eventId: string) {
    const formatPO = await this.txHost.tx
      .selectFrom('formats')
      .selectAll()
      .where('eventId', '=', eventId)
      .executeTakeFirst()
    return formatPO
  }

  private async getPhasesPOByFormatId(formatId: string) {
    const phasePOs = await this.txHost.tx
      .selectFrom('phases')
      .selectAll()
      .where('formatId', '=', formatId)
      .orderBy('index')
      .execute()
    return phasePOs
  }

  private async savePhases(format: Format): Promise<void> {
    const newPhases = format.phases
    const oldPhasePOs = await this.getPhasesPOByFormatId(format.id.value)
    const phasesToDel = oldPhasePOs
      .filter((phasePO) => !newPhases.some((newPhase) => newPhase.id.value === phasePO.id))
      .map((po) => PhaseMapper.toEntity(po, []))
    const idsToDel = phasesToDel.map((phase) => phase.id.value)
    idsToDel.length &&
      (await this.txHost.tx
        .deleteFrom('phases')
        .where('formatId', '=', format.id.value)
        .where('id', 'in', idsToDel)
        .execute())
    const phasePOs = newPhases.map(PhaseMapper.toPO)
    phasePOs.forEach((po) => {
      po.schema = json(po.schema) as any
      po.alias = json(po.alias) as any
    })
    await this.txHost.tx
      .insertInto('phases')
      .values(phasePOs)
      .onDuplicateKeyUpdate((eb) => ({
        name: values(eb.ref('name')),
        index: values(eb.ref('index')),
        status: values(eb.ref('status')),
        schema: values(eb.ref('schema')),
        alias: values(eb.ref('alias')),
        eventId: values(eb.ref('eventId')),
        type: values(eb.ref('type'))
      }))
      .execute()
  }
}
