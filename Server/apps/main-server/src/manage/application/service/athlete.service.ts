import { AthleteAlreadyExistsException } from '../../../shared/exception/exceptions'
import { AthleteFactory } from '../../domain/factory/athlete.factory'
import { AthleteRepo } from '../../domain/port/athlete.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class AthleteService {
  constructor(
    private readonly athleteFactory: AthleteFactory,
    @Inject(AthleteRepo) private readonly athleteRepo: AthleteRepo
  ) {}

  public async createAthlete(
    userId: string,
    props: {
      nickname: string | null
      clubName: string | null
      country: string | null
      artPhotoUrlOrPath: string | null
    }
  ) {
    let athlete = await this.athleteRepo.getAthleteByUserId(userId)
    if (athlete) throw new AthleteAlreadyExistsException()
    athlete = await this.athleteFactory.create({ userId, ...props })
    await this.athleteRepo.save(athlete)
    return athlete
  }

  public async updateAthlete(
    userId: string,
    props: {
      nickname: string | null
      clubName: string | null
      country: string | null
      artPhotoUrlOrPath: string | null
    }
  ) {
    let athlete = await this.athleteRepo.getAthleteByUserId(userId)
    if (!athlete) {
      athlete = await this.createAthlete(userId, props)
    } else {
      athlete.changeNicknameTo(props.nickname)
      athlete.changeClubNameTo(props.clubName)
      athlete.changeCountryTo(props.country)
      athlete.changeArtPhotoTo(props.artPhotoUrlOrPath)
    }
    await this.athleteRepo.save(athlete)
  }
}
