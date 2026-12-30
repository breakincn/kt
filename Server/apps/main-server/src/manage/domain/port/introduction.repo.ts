import { Introduction } from '../model/introduction.entity'

export const IntroductionRepo = Symbol('IntroductionRepo')

export interface IntroductionRepo {
  save(introduction: Introduction): Promise<void>
  getMatchIntroductionByOwnerId(ownerId: string): Promise<Introduction | undefined>
  getSeasonIntroductionByOwnerId(ownerId: string): Promise<Introduction | undefined>
  getOfficialIntroductionByOwnerId(ownerId: string): Promise<Introduction | undefined>
}
