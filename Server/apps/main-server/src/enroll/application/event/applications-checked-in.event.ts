import { Application } from '../../domain/model/application.entity'

export class ApplicationsCheckedInEvent {
  public static readonly NAME = 'application.checkIn'

  constructor(
    public readonly applications: Application[],
    public readonly eventId: string
  ) {}
}
