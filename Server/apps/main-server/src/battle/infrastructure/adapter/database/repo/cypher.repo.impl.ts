import { OfficialRepo } from '../../../../../manage/domain/port/official.repo'
import { values } from '../../../../../shared/kysely/json-cast'
import { MyKyselyAdapter } from '../../../../../shared/schemas/kysely'
import { Board } from '../../../../domain/model/arena/board.entity'
import { Cypher } from '../../../../domain/model/arena/cypher.entity'
import { BattleRepo } from '../../../../domain/repo/battle.repo'
import { BoardRepo } from '../../../../domain/repo/board.repo'
import { CypherRepo } from '../../../../domain/repo/cypher.repo'
import { CypherMapper } from '../mapper/cypher.mapper'
import { TransactionHost } from '@nestjs-cls/transactional'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class CypherRepoImpl implements CypherRepo {
  constructor(
    @Inject(OfficialRepo) private readonly officialRepo: OfficialRepo,
    @Inject(BattleRepo) private readonly battleRepo: BattleRepo,
    @Inject(BoardRepo) private readonly boardRepo: BoardRepo,
    private readonly txHost: TransactionHost<MyKyselyAdapter>
  ) {}

  public async getCyphersByArenaId(arenaId: string, boards?: Board[]): Promise<Cypher[]> {
    const cypherPOs = await this.txHost.tx.selectFrom('cyphers').selectAll().where('arenaId', '=', arenaId).execute()
    const officialIds = cypherPOs.flatMap((po) => po.referees)
    const allOfficials = await this.officialRepo.getOfficialsByIds(officialIds)
    const battleIds = cypherPOs.flatMap((po) => [
      ...po.finishedBattleSets.flat(),
      ...po.runningBattleSets.flat(),
      ...po.pendingBattleSets.flat()
    ])
    const allBattles = await this.battleRepo.getBattlesByIds(battleIds)
    const allBoards = boards ? boards : await this.boardRepo.getBoardsByArenaId(arenaId)
    const cyphers = cypherPOs.map((cypherPO) => {
      const officials = allOfficials.filter((official) => cypherPO.referees.includes(official.id.value))
      const finishedBattleSets = cypherPO.finishedBattleSets.map((battles) => {
        return battles.map((battleId) => {
          const battle = allBattles.find((battle) => battle.id.value === battleId)
          if (!battle) throw new Error('Battle not found')
          return battle
        })
      })
      const runningBattleSets = cypherPO.runningBattleSets.map((battles) => {
        return battles.map((battleId) => {
          const battle = allBattles.find((battle) => battle.id.value === battleId)
          if (!battle) throw new Error('Battle not found')
          return battle
        })
      })
      const pendingBattleSets = cypherPO.pendingBattleSets.map((battles) => {
        return battles.map((battleId) => {
          const battle = allBattles.find((battle) => battle.id.value === battleId)
          if (!battle) throw new Error('Battle not found')
          return battle
        })
      })
      const boards = allBoards.filter((board) => cypherPO.boards.includes(board.id.value))
      return CypherMapper.toEntity(
        cypherPO,
        officials,
        boards,
        finishedBattleSets,
        runningBattleSets,
        pendingBattleSets
      )
    })
    return cyphers
  }

  public async save(cyphers: Cypher[]): Promise<void> {
    const cypherPOs = cyphers.map((cypher) => CypherMapper.toPO(cypher))
    if (cypherPOs.length !== 0)
      await this.txHost.tx
        .insertInto('cyphers')
        .values(cypherPOs)
        .onDuplicateKeyUpdate((eb) => ({
          referees: values(eb.ref('referees')),
          boards: values(eb.ref('boards')),
          finishedBattleSets: values(eb.ref('finishedBattleSets')),
          runningBattleSets: values(eb.ref('runningBattleSets')),
          pendingBattleSets: values(eb.ref('pendingBattleSets'))
        }))
        .execute()
  }

  public async delete(cyphers: Cypher[]): Promise<void> {
    const cypherIds = cyphers.map((cypher) => cypher.id.value)
    if (cypherIds.length !== 0) await this.txHost.tx.deleteFrom('cyphers').where('id', 'in', cypherIds).execute()
  }
}
