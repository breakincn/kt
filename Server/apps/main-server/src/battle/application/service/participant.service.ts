import { Application } from '../../../enroll/domain/model/application.entity'
import { ApplicationTypeEnum } from '../../../enroll/types/application-type.enum'
import { AthleteRepo } from '../../../manage/domain/port/athlete.repo'
import { ParticipantFactory } from '../../domain/factory/participant.factory'
import { ParticipantTypeEnum } from '../../domain/model/participant.entity'
import { ParticipantRepo } from '../../domain/repo/participant.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class ParticipantService {
  constructor(
    @Inject(AthleteRepo) private readonly athleteRepo: AthleteRepo,
    @Inject(ParticipantRepo) private readonly participantRepo: ParticipantRepo,
    private readonly participantFactory: ParticipantFactory
  ) {}

  async createParticipants(applications: Application[], eventId: string) {
    const athleteIds = applications
      .map((app) => {
        return app.profiles.map((profile) => {
          return profile.athleteId.value
        })
      })
      .flat()

    const athletes = await this.athleteRepo.getAthletesByIds(athleteIds)

    const participants = applications.map((app) => {
      const athleteIds = app.profiles.map((profile) => {
        return profile.athleteId.value
      })
      const relatedAthletes = athletes.filter((athlete) => athleteIds.includes(athlete.id.value))
      return this.participantFactory.create({
        name: app.name.content,
        bibNo: app.bibNo!.toString(),
        type: this.getParticipantTypeFrom(app.type.name),
        representId: app.representId.value,
        eventId: eventId,
        athletes: relatedAthletes
      })
    })

    await this.participantRepo.save(participants)
  }

  private getParticipantTypeFrom(type: ApplicationTypeEnum) {
    switch (type) {
      case ApplicationTypeEnum.PERSONAL:
        return ParticipantTypeEnum.INDIVIDUAL
      case ApplicationTypeEnum.GROUP:
        return ParticipantTypeEnum.TEAM
    }
  }
}
