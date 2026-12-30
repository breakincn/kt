import { BibNo } from '../../../manage/domain/model/bib-number.vo'
import { Factory } from '../../../shared/ddd/factory/factory'
import { BusinessValidator } from '../../../shared/ddd/validator/business-validator'
import ID from '../../../shared/ddd/value-objects/identifier.vo'
import { Phone } from '../../../shared/ddd/value-objects/phone.vo'
import { Text } from '../../../shared/ddd/value-objects/text.vo'
import { ApplicationStateEnum } from '../../types/application-state.enum'
import { ApplicationTypeEnum } from '../../types/application-type.enum'
import { Application } from '../model/application.entity'
import { ApplicationState } from '../model/enum-type-vo/application-state.vo'
import { ApplicationType } from '../model/enum-type-vo/application-type.vo'
import { Profile as ProfileConstructor } from '../model/profile.vo'
import { Injectable } from '@nestjs/common'

type Basic = {
  name: string
  phone: string
  type: ApplicationTypeEnum
  representId: string
}

type Profile = {
  name: string
  phone: string
  idCard: string | null
  emergency: string | null
  idCardPhoto: string[] | null
  insurance: string[] | null
  athleteId: string
}

type Common = {
  id: string | null
  state: ApplicationStateEnum
  type: ApplicationTypeEnum
  bibNo: string | null
  userId: string | null
  activityId: string
  name: string
  phone: string
  representId: string
}

class ApplicationBuilder extends Factory<Application> {
  constructor(entity: Application, businessValidators: BusinessValidator[] = []) {
    super(entity, businessValidators)
  }
}

@Injectable()
export class ApplicationFactory {
  constructor() {}

  static create(commonProps: Common, profiles: Profile[]) {
    const application = new Application({
      id: commonProps.id ? new ID(commonProps.id) : ID.generate(),
      state: new ApplicationState(commonProps.state),
      type: new ApplicationType(commonProps.type),
      bibNo: commonProps.bibNo ? new BibNo(commonProps.bibNo) : null,
      userId: commonProps.userId ? new ID(commonProps.userId) : null,
      activityId: new ID(commonProps.activityId),
      name: new Text(commonProps.name),
      phone: new Phone(commonProps.phone),
      representId: new ID(commonProps.representId),
      profiles: profiles.map((profile) => new ProfileConstructor(profile))
    })
    return application
  }

  public async createApplication(userId: string, activityId: string, basic: Basic, profiles: Profile[]) {
    const application = ApplicationFactory.create(
      {
        id: null,
        state: ApplicationStateEnum.PENDING,
        type: basic.type,
        bibNo: null,
        userId,
        activityId,
        name: basic.name,
        phone: basic.phone,
        representId: basic.representId
      },
      profiles
    )
    return await new ApplicationBuilder(application).build()
  }
}
