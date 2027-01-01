import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { nanoIdGenerator } from '../../../shared/utils/nanoId/nano-generator'
import { Board } from '../model/arena/board.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class BoardFactory {
  constructor() {}

  /** 第四个参数是 boards.arenaId（外键指向 arenas.id），不是 matchId */
  public static create(id: string | null, name: string, code: string, arenaId: string) {
    return new Board(id ? new ID(id) : ID.generate(), new Text(name), new Text(code), new ID(arenaId))
  }

  public async create(name: string, arenaId: string) {
    const code = nanoIdGenerator(8)
    return BoardFactory.create(null, name, code, arenaId)
  }
}
