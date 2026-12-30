import { Athlete } from '../model/athlete.entity'

export const AthleteRepo = Symbol('AthleteRepo')

export interface AthleteRepo {
  getAthleteByUserId(userId: string): Promise<Athlete | undefined>
  getAthletesByIds(ids: string[]): Promise<Athlete[]>
  save(athlete: Athlete): Promise<void>
  saveM(athletes: Athlete[]): Promise<void>
}
