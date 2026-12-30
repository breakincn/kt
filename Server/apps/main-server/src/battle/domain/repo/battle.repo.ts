import { Battle } from '../model/battle/battle.entity'

export const BattleRepo = Symbol('BattleRepo')

export interface BattleRepo {
  save(battles: Battle[]): Promise<void>
  delete(battles: Battle[]): Promise<void>
  getBattleById(GroupId: string): Promise<Battle | undefined>
  getBattlesByIds(battleIds: string[]): Promise<Battle[]>
  getBattlesByGroupId(GroupId: string): Promise<Battle[]>
  getBattlesByGroupIds(GroupId: string[]): Promise<Battle[]>
}
