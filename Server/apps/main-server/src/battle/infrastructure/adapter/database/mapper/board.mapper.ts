import { boards } from '../../../../../shared/schemas'
import { BoardFactory } from '../../../../domain/factory/board.factory'
import { Board } from '../../../../domain/model/arena/board.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof boards>>
type Insert = Insertable<Kyselify<typeof boards>>

export class BoardMapper {
  public static toPO(entity: Board): Insert {
    return {
      id: entity.id.value,
      name: entity.name.content,
      code: entity.code.content,
      arenaId: entity.arenaId.value
    }
  }

  public static toEntity(boardPO: Select): Board {
    return BoardFactory.create(boardPO.id, boardPO.name, boardPO.code, boardPO.arenaId)
  }
}
