import { Official } from '../../../manage/domain/model/official.entity'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Board } from '../model/arena/board.entity'
import { Cypher } from '../model/arena/cypher.entity'
import { Battle } from '../model/battle/battle.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class CypherFactory {
  public static create(
    id: string | null,
    index: number,
    arenaId: string,
    officials: Official[],
    boards: Board[],
    finishedBattleSets: Battle[][],
    runningBattleSets: Battle[][],
    pendingBattleSets: Battle[][]
  ) {
    return new Cypher(
      id ? new ID(id) : ID.generate(),
      index,
      new ID(arenaId),
      officials,
      boards,
      finishedBattleSets,
      runningBattleSets,
      pendingBattleSets
    )
  }

  public create(index: number, arenaId: string, officials: Official[], boards: Board[], pendingBattleSets: Battle[][]) {
    return CypherFactory.create(null, index, arenaId, officials, boards, [], [], pendingBattleSets)
  }
}
