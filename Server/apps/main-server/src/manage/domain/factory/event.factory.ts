import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { NoPermissionToAccessResourceException } from '../../../shared/exception/exceptions'
import { DanceStyleEnum } from '../../types/dance-style.enum'
import { EventStatusEnum } from '../../types/event-status.enum'
import { BibNoSpec } from '../model/bib-number-spec.vo'
import { EventStatus } from '../model/enum-type-vo/event-status.vo'
import { EventType } from '../model/enum-type-vo/event-type.vo'
import { Style } from '../model/enum-type-vo/style.vo'
import { Event } from '../model/event.entity'
import { MatchRepo } from '../port/match.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class EventFactory {
  constructor(@Inject(MatchRepo) private readonly matchRepo: MatchRepo) {}

  static create(props: {
    id: string | null
    name: string
    status: string
    style: DanceStyleEnum
    bibNoSpec: { prefix: string | null; suffix: string | null; startNo: number; endNo: number }
    type: string
    matchId: string
    tenantId: string
  }) {
    const newEvent = new Event({
      id: props.id ? new ID(props.id) : ID.generate(),
      name: new Text(props.name),
      style: new Style(props.style),
      bibNoSpec: new BibNoSpec(
        props.bibNoSpec.startNo,
        props.bibNoSpec.endNo,
        props.bibNoSpec.prefix,
        props.bibNoSpec.suffix
      ),
      status: new EventStatus(props.status),
      type: new EventType(props.type),
      matchId: new ID(props.matchId),
      tenantId: new ID(props.tenantId)
    })
    return newEvent
  }

  public async create(
    tenantId: string,
    matchId: string,
    props: {
      name: string
      style: DanceStyleEnum
      bibNoSpec: { prefix: string | null; suffix: string | null; startNo: number; endNo: number }
      type: string
    }
  ) {
    const matchOfTenant = await this.matchRepo.getMatchByIdAndTenantId(matchId, tenantId)
    if (!matchOfTenant) throw new NoPermissionToAccessResourceException()
    const newEvent = EventFactory.create({
      id: null,
      name: props.name,
      style: props.style,
      bibNoSpec: props.bibNoSpec,
      type: props.type,
      status: EventStatusEnum.NEW,
      matchId,
      tenantId
    })
    return newEvent
  }
}
