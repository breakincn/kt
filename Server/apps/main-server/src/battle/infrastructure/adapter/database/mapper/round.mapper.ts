import { gradings, rounds } from '../../../../../shared/schemas'
import { GradingFactory } from '../../../../domain/factory/grading.factory'
import { RoundFactory } from '../../../../domain/factory/round.factory'
import { Grading, Rating, RatingDetail } from '../../../../domain/model/battle/grading.entity'
import { Round } from '../../../../domain/model/battle/round.entity'
import { Summary } from '../../../../domain/model/battle/summary.vo'
import { Dimension } from '../../../../domain/model/grade-schema/dimension.vo'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type RoundSelect = Selectable<Kyselify<typeof rounds>>
type RoundInsert = Insertable<Kyselify<typeof rounds>>

export class RoundMapper {
  public static toEntity(po: RoundSelect, gradings: Grading[]): Round {
    return RoundFactory.create(
      po.id,
      po.battleId,
      po.index,
      gradings,
      po.summaries.map((s) => new Summary(s.breakerId, s.score, s.round, s.vote))
    )
  }

  public static toPO(entity: Round): RoundInsert {
    return {
      id: entity.id.value,
      index: entity.index,
      battleId: entity.battleId.value,
      summaries: entity.summaries.map((s) => ({
        breakerId: s.breakerId,
        score: s.score,
        round: s.round,
        vote: s.vote
      }))
    }
  }
}

type GradingSelect = Selectable<Kyselify<typeof gradings>>
type GradingInsert = Insertable<Kyselify<typeof gradings>>

export class GradingMapper {
  public static toEntity(po: GradingSelect): Grading {
    return GradingFactory.create(
      po.id,
      po.refereeId,
      po.roundId,
      po.ratings.map(
        (r) =>
          new Rating(
            r.breakerId,
            r.details.map((d) => new RatingDetail(new Dimension(d.dimension.name, d.dimension.value), d.score))
          )
      )
    )
  }

  public static toPO(entity: Grading): GradingInsert {
    return {
      id: entity.id.value,
      refereeId: entity.refereeId.value,
      roundId: entity.roundId.value,
      ratings: entity.ratings.map((r) => ({
        breakerId: r.breakerId,
        details: r.details.map((d) => ({
          dimension: {
            name: d.dimension.name,
            value: d.dimension.value
          },
          score: d.score
        }))
      }))
    }
  }
}
