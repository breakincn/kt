import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { ArenaSchema } from '../model/arena-schema/arena.schema.entity'
import { Injectable } from '@nestjs/common'

class ArenaSchemaBuilder extends Factory<ArenaSchema> {
  constructor(entity: ArenaSchema, validators: BusinessValidator[] = []) {
    super(entity, validators)
  }
}

@Injectable()
export class ArenaSchemaFactory {
  constructor() {}

  static create(params: { id: string | null; name: string; matchId: string; referees: string[][] }) {
    return new ArenaSchema(
      params.id ? new ID(params.id) : ID.generate(),
      new Text(params.name),
      new ID(params.matchId),
      params.referees.map((r) => r.map((id) => new ID(id)))
    )
  }

  public async create(name: string, matchId: string, referees: string[][]) {
    const arenaSchema = ArenaSchemaFactory.create({
      id: null,
      name,
      matchId,
      referees
    })
    return new ArenaSchemaBuilder(arenaSchema).build()
  }
}
