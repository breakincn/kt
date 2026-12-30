import { json, values } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Phase } from '../../../../domain/model/phase/phase.entity'
import { GroupRepo } from '../../../../domain/repo/group.repo'
import { PhaseRepo } from '../../../../domain/repo/phase.repo'
import { PhaseMapper } from '../mapper/phase.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class PhaseRepoImpl implements PhaseRepo {
  constructor(
    @Inject(GroupRepo) private readonly groupRepo: GroupRepo,
    private readonly txHost: TransactionHost<MyKyselyAdapter>
  ) {}

  public async getPhaseById(id: string): Promise<Phase | undefined> {
    const po = await this.txHost.tx.selectFrom('phases').selectAll().where('id', '=', id).executeTakeFirst()
    if (!po) return undefined
    const groups = await this.groupRepo.getGroupsByPhaseId(id)
    return PhaseMapper.toEntity(po, groups)
  }

  public async getPhasesByEventId(eventId: string): Promise<Phase[]> {
    const po = await this.txHost.tx
      .selectFrom('phases')
      .selectAll()
      .where('eventId', '=', eventId)
      .orderBy('index')
      .execute()
    return po.map((po) => PhaseMapper.toEntity(po, []))
  }

  public async save(phases: Phase[]): Promise<void> {
    const phasePOs = phases.map(PhaseMapper.toPO)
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
    await Promise.all(phases.map(async (phase) => await this.saveGroups(phase)))
  }

  private async saveGroups(phase: Phase): Promise<void> {
    const groups = phase.groups
    const existsGroups = await this.groupRepo.getGroupsByPhaseId(phase.id.value)
    const groupsToDel = existsGroups.filter((group) => !groups.find((g) => g.id.value === group.id.value))
    await this.groupRepo.delete(groupsToDel)
    await this.groupRepo.save(groups)
  }

  public async delete(phases: Phase[]): Promise<void> {
    const phaseIds = phases.map((phase) => phase.id.value)
    await this.txHost.tx.deleteFrom('phases').where('id', 'in', phaseIds).execute()
  }
}
