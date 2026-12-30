import { Photo } from '../../shared/ddd/value-objects/photo.vo'
import { AthleteQueryRepo } from './athlete-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class AthleteQueryService {
  constructor(@Inject(AthleteQueryRepo) private readonly athleteQueryRepo: AthleteQueryRepo) {}

  async getAthleteByUserId(userId: string) {
    const result = await this.athleteQueryRepo.getAthleteByUserId(userId)
    if (!result) {
      return null
    }
    return {
      id: result.id,
      userId: result.userId,
      nickname: result.nickname,
      clubName: result.clubName,
      country: result.country,
      artPhoto: result.artPhotoPath ? Photo.fullUrl(result.artPhotoPath) : null
    }
  }
}
