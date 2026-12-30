import { applications } from '../../../../../shared/schemas'
import { ApplicationFactory } from '../../../../domain/factory/application.factory'
import { Application } from '../../../../domain/model/application.entity'
import { Kyselify } from 'drizzle-orm/kysely'
import { Insertable, Selectable } from 'kysely'

type Select = Selectable<Kyselify<typeof applications>>
type Insert = Insertable<Kyselify<typeof applications>>

export class ApplicationMapper {
  static toEntity(po: Select): Application {
    return ApplicationFactory.create(
      {
        id: po.id,
        state: po.state,
        type: po.type,
        bibNo: po.bibNo,
        userId: po.userId,
        activityId: po.activityId,
        name: po.name,
        phone: po.phone,
        representId: po.representId
      },
      po.profiles
    )
  }

  static toPO(application: Application): Insert {
    return {
      id: application.id.value,
      state: application.state.name,
      type: application.type.name,
      bibNo: application.bibNo ? application.bibNo.toString() : null,
      userId: application.userId ? application.userId.value : null,
      activityId: application.activityId.value,
      name: application.name.content,
      phone: application.phone.number,
      representId: application.representId.value,
      profiles: application.profiles.map((profile) => ({
        athleteId: profile.athleteId.value,
        name: profile.name.content,
        phone: profile.phone.number,
        idCard: profile.idCard ? profile.idCard.identity.identityCardNumber : null,
        emergency: profile.emergency ? profile.emergency.number : null,
        idCardPhoto: profile.idCardPhoto ? profile.idCardPhoto.map((photo) => photo.path) : null,
        insurance: profile.insurance ? profile.insurance.map((photo) => photo.path) : null
      }))
    }
  }
}
