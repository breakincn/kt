import { Official } from '../../../../../manage/domain/model/official.entity'
import { cyphers } from '../../../../../shared/schemas'
import { CypherFactory } from '../../../../domain/factory/cypher.factory'
import { Board } from '../../../../domain/model/arena/board.entity'
import { Cypher } from '../../../../domain/model/arena/cypher.entity'
import { Battle } from '../../../../domain/model/battle/battle.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof cyphers>>
type Insert = Insertable<Kyselify<typeof cyphers>>

export class CypherMapper {
  public static toEntity(
    po: Select,
    officials: Official[],
    boards: Board[],
    finishedBattleSets: Battle[][],
    runningBattleSets: Battle[][],
    pendingBattleSets: Battle[][]
  ): Cypher {
    return CypherFactory.create(
      po.id,
      po.index,
      po.arenaId,
      officials,
      boards,
      finishedBattleSets,
      runningBattleSets,
      pendingBattleSets
    )
  }

  public static toPO(entity: Cypher): Insert {
    const entityPO: Insert = {
      id: entity.id.value,
      index: entity.index,
      arenaId: entity.arenaId.value,
      referees: entity.officials.map((official) => official.id.value),
      boards: entity.boards.map((board) => board.id.value),
      finishedBattleSets: entity.finishedBattleSets.map((battles) => battles.map((battle) => battle.id.value)),
      runningBattleSets: entity.runningBattleSets.map((battles) => battles.map((battle) => battle.id.value)),
      pendingBattleSets: entity.pendingBattleSets.map((battles) => battles.map((battle) => battle.id.value))
    }
    return entityPO
  }
}
