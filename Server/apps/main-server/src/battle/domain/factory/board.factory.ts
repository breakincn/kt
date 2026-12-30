import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { nanoIdGenerator } from '../../../shared/utils/nanoId/nano-generator'
import { Board } from '../model/arena/board.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class BoardFactory {
  constructor() {}

  public static create(id: string | null, name: string, code: string, matchId: string) {
    return new Board(id ? new ID(id) : ID.generate(), new Text(name), new Text(code), new ID(matchId))
  }

  public async create(name: string, matchId: string) {
    const code = nanoIdGenerator(8)
    return BoardFactory.create(null, name, code, matchId)
  }
}
