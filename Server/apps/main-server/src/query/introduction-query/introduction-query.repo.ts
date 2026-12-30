import { IntroductionTypeEnum } from '../../manage/types/introduction-type.enum'
import { IntroductionQuery } from '../query-type'

export const IntroductionQueryRepo = Symbol('IntroductionQueryRepo')
export interface IntroductionQueryRepo {
  getIntroduction(queryObject: {
    type: IntroductionTypeEnum
    ownerId: string
  }): Promise<IntroductionQuery | undefined>
}
