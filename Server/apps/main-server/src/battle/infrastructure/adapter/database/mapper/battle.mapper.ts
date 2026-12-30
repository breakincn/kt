import ID from '../../../../../shared/ddd/value-objects/identifier.vo'
import { Photo } from '../../../../../shared/ddd/value-objects/photo.vo'
import { Text } from '../../../../../shared/ddd/value-objects/text.vo'
import { battles, breakers, referees } from '../../../../../shared/schemas'
import { BattleFactory } from '../../../../domain/factory/battle.factory'
import { Battle } from '../../../../domain/model/battle/battle.entity'
import { Breaker, BreakerTypeEnum } from '../../../../domain/model/battle/breaker.entity'
import { BreakerBye } from '../../../../domain/model/battle/breaker/breaker-bye.vo'
import { BreakerColor, BreakerHBD } from '../../../../domain/model/battle/breaker/breaker-hbd.vo'
import { BreakerTBD } from '../../../../domain/model/battle/breaker/breaker-tbd.vo'
import { Referee } from '../../../../domain/model/battle/referee.entity'
import { Round } from '../../../../domain/model/battle/round.entity'
import { Summary } from '../../../../domain/model/battle/summary.vo'
import { GroupMember } from '../../../../domain/model/group/group-member.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type BattleSelect = Selectable<Kyselify<typeof battles>>
type BattleInsert = Insertable<Kyselify<typeof battles>>

export class BattleMapper {
  public static toEntity(po: BattleSelect, rounds: Round[], referees: Referee[], breakers: Breaker[]): Battle {
    return BattleFactory.create({
      id: po.id,
      status: po.status,
      index: po.index,
      type: po.type,
      referees: referees,
      breakers: breakers,
      rounds: rounds,
      summaries: po.summaries.map((s) => new Summary(s.breakerId, s.score, s.round, s.vote)),
      groupId: po.groupId,
      phaseId: po.phaseId,
      phaseAlias: po.phaseAlias,
      startFrom: po.startFrom,
      endAt: po.endAt
    })
  }

  public static toPO(entity: Battle): BattleInsert {
    return {
      id: entity.id.value,
      status: entity.status.name,
      index: entity.index,
      type: entity.type.name,
      summaries: entity.summaries.map((s) => ({
        breakerId: s.breakerId,
        score: s.score,
        round: s.round,
        vote: s.vote
      })),
      groupId: entity.groupId.value,
      phaseId: entity.phaseId.value,
      phaseAlias: entity.phaseAlias,
      startFrom: entity.startFrom,
      endAt: entity.endAt
    }
  }
}

type BreakerSelect = Selectable<Kyselify<typeof breakers>>
type BreakerInsert = Insertable<Kyselify<typeof breakers>>

export class BreakerMapper {
  public static toEntity(po: BreakerSelect, member: GroupMember | null): Breaker {
    switch (po.type) {
      case BreakerTypeEnum.BYE:
        return new BreakerBye(new ID(po.id), new ID(po.battleId))
      case BreakerTypeEnum.TBD:
        return new BreakerTBD(new ID(po.id), new ID(po.battleId))
      case BreakerTypeEnum.HBD:
        if (!member) throw new Error('Member not found')
        return new BreakerHBD(new ID(po.id), member, new BreakerColor(po.color!), new ID(po.battleId))
    }
  }

  public static toPO(entity: Breaker): BreakerInsert {
    switch (entity.type.name) {
      case BreakerTypeEnum.BYE:
        return {
          id: entity.id.value,
          type: entity.type.name,
          battleId: entity.battleId.value
        }
      case BreakerTypeEnum.TBD:
        return {
          id: entity.id.value,
          type: entity.type.name,
          battleId: entity.battleId.value
        }
      case BreakerTypeEnum.HBD:
        const breakerHBD = entity as BreakerHBD
        return {
          id: breakerHBD.id.value,
          type: breakerHBD.type.name,
          groupMemberId: breakerHBD.groupMember.id.value,
          color: breakerHBD.color.value,
          battleId: entity.battleId.value
        }
      default:
        throw new Error('Invalid breaker type')
    }
  }
}

type RefereeSelect = Selectable<Kyselify<typeof referees>>
type RefereeInsert = Insertable<Kyselify<typeof referees>>

export class RefereeMapper {
  public static toEntity(po: RefereeSelect): Referee {
    return new Referee(
      new ID(po.id),
      new ID(po.officialId),
      po.index,
      new Text(po.name),
      new Photo(po.avatar),
      new ID(po.battleId)
    )
  }

  public static toPO(entity: Referee): RefereeInsert {
    return {
      id: entity.id.value,
      officialId: entity.officialId.value,
      index: entity.index,
      name: entity.name.content,
      avatar: entity.avatar.path,
      battleId: entity.battleId.value
    }
  }
}
