import { Photo } from '../../shared/ddd/value-objects/photo.vo'
import { Paginate } from '../../shared/paginate/paginate'
import { DateTimeHelper } from '../../shared/utils/date/date-time-helper'
import { MomentQueryRepo } from './moment-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class MomentQueryService {
  constructor(@Inject(MomentQueryRepo) private readonly momentQueryRepo: MomentQueryRepo) {}

  public async getMomentsOfMatch(matchId: string, paginateObj: Paginate) {
    const result = await this.momentQueryRepo.getMomentsOfMatch(matchId, paginateObj)
    return {
      data: result.data.map((moment) => ({
        id: moment.id,
        fullUrl: Photo.fullUrl(moment.path),
        description: moment.description,
        createdAt: new DateTimeHelper(moment.createdAt).formatToLocalDateTimeString()
      })),
      pagination: result.pagination
    }
  }

  public async getMomentsOfSeason(seasonId: string, paginateObj: Paginate) {
    const result = await this.momentQueryRepo.getMomentsOfSeason(seasonId, paginateObj)
    return {
      data: result.data.map((moment) => ({
        id: moment.id,
        fullUrl: Photo.fullUrl(moment.path),
        description: moment.description,
        createdAt: new DateTimeHelper(moment.createdAt).formatToLocalDateTimeString()
      })),
      pagination: result.pagination
    }
  }
}
