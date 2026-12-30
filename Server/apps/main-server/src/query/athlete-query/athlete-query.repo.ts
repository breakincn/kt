import { AthleteQuery } from '../query-type'

export const AthleteQueryRepo = Symbol('AthleteQueryRepo')
export interface AthleteQueryRepo {
  getAthleteByUserId(userId: string): Promise<AthleteQuery | undefined>
}
