import { Activity } from '../model/activity.entity'
import { Application } from '../model/application.entity'
import { Injectable } from '@nestjs/common'

@Injectable()
export class BibNoService {
  constructor() {}

  public genRandomBibNo(activity: Activity, application: Application) {
    console.log(activity, application)
    return '123'
  }
}
