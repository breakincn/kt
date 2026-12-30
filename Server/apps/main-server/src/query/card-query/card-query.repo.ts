export const CardQueryRepo = Symbol('CardQueryRepo')

export interface CardQueryRepo {
  getCardByUserId(userId: string): Promise<any>
}
