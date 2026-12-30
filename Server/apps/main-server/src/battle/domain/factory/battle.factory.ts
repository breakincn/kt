import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { PhaseAliasEnum } from '../../type/phase-alias.enum'
import { RunningStatusEnum } from '../../type/running-status.enum'
import { Battle, BattleType, BattleTypeEnum } from '../model/battle/battle.entity'
import { Breaker } from '../model/battle/breaker.entity'
import { Referee } from '../model/battle/referee.entity'
import { Round } from '../model/battle/round.entity'
import { Summary } from '../model/battle/summary.vo'
import { RunningStatus } from '../model/running-status.vo'
import { Injectable } from '@nestjs/common'

@Injectable()
export class BattleFactory {
  constructor() {}

  public static create(params: {
    id: string | null
    status: RunningStatusEnum
    index: number
    type: BattleTypeEnum
    referees: Referee[]
    breakers: Breaker[]
    rounds: Round[]
    summaries: Summary[]
    groupId: string
    phaseId: string
    phaseAlias: PhaseAliasEnum
    startFrom: Date | null
    endAt: Date | null
  }) {
    return new Battle({
      id: params.id ? new ID(params.id) : ID.generate(),
      status: new RunningStatus(params.status),
      index: params.index,
      type: new BattleType(params.type),
      referees: params.referees,
      breakers: params.breakers,
      rounds: params.rounds,
      summaries: params.summaries,
      groupId: new ID(params.groupId),
      phaseId: new ID(params.phaseId),
      phaseAlias: params.phaseAlias,
      startFrom: params.startFrom,
      endAt: params.endAt
    })
  }
}
