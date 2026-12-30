import { Official } from '../../../manage/domain/model/official.entity'
import { OfficialRepo } from '../../../manage/domain/port/official.repo'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { PhaseAliasEnum } from '../../type/phase-alias.enum'
import { PhaseTypeEnum } from '../../type/phase-type.enum'
import { CypherFactory } from '../factory/cypher.factory'
import { Arena } from '../model/arena/arena.entity'
import { Cypher } from '../model/arena/cypher.entity'
import { Unit } from '../model/match-schedule/unit.entity'
import { Phase } from '../model/phase/phase.entity'
import { KnockoutAllocator } from './allocator/knockout.allocator'
import { QualificationAllocator } from './allocator/qualification.allocator'
import { RoundRobinAllocator } from './allocator/round-robin.allocator'
import { SelectionAllocator } from './allocator/selection.allocator'
import { Inject } from '@nestjs/common'

export class ArenaManageService {
  constructor(
    @Inject(OfficialRepo) private readonly officialRepo: OfficialRepo,
    private readonly cypherFactory: CypherFactory
  ) {}

  public async initialize(arena: Arena, phases: Phase[], unit: Unit) {
    if (arena.isBusy()) throw new Error('Arena is busy')
    if (unit.arenaSchema == null) throw new Error('arena schema is null')
    const officialsList = await this.getOfficialsList(unit.arenaSchema.referees)
    arena.cyphers = this.createCyphers(unit, arena, officialsList, phases.concat())
  }

  private async getOfficialsList(refereesList: ID[][]) {
    const officialIds = refereesList.flatMap((referees) => referees.map((id) => id))
    const officials = await this.officialRepo.getOfficialsByIds(officialIds.map((id) => id.value))
    return refereesList.map((referees) => {
      return referees.map((id) => {
        const official = officials.find((official) => official.id.value === id.value)
        if (!official) throw new Error('official not found')
        return official
      })
    })
  }

  private createCyphers(unit: Unit, arena: Arena, officialsList: Official[][], phases: Phase[]) {
    const cyphers: Cypher[] = []
    const sections = unit.sections
    let cypherIndex = 0
    for (const section of sections) {
      const phase = phases.find((phase) => phase.id === section.phaseId)
      if (!phase) throw new Error('phase not found')
      const officialSets = officialsList.slice(cypherIndex, cypherIndex + section.cypher)
      for (let i = 0; i < officialSets.length; i++) {
        const newCypher = this.cypherFactory.create(cypherIndex + i, arena.id.value, officialSets[i], arena.boards, [])
        cyphers.push(newCypher)
      }
      this.allocateBattles(phase, cyphers, section.alias)
      cypherIndex += section.cypher
    }
    return cyphers
  }

  private allocateBattles(phase: Phase, cyphers: Cypher[], alias: PhaseAliasEnum) {
    const allocator = this.getAllocator(phase)
    allocator.allocate(phase, cyphers, alias)
  }

  private getAllocator(phase: Phase) {
    switch (phase.type.name) {
      case PhaseTypeEnum.SELECTION:
        return new SelectionAllocator()
      case PhaseTypeEnum.QUALIFICATION:
        return new QualificationAllocator()
      case PhaseTypeEnum.ROUND_ROBIN:
        return new RoundRobinAllocator()
      case PhaseTypeEnum.KNOCKOUT:
        return new KnockoutAllocator()
      default:
        throw new Error('phase type not supported')
    }
  }
}
