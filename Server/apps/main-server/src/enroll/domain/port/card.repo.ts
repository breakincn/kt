import { Card } from '../model/card.entity'

export const CardRepo = Symbol('CardRepo')
export interface CardRepo {
  save(card: Card): Promise<void>
  getCardByUserId(userId: string): Promise<Card | undefined>
}
