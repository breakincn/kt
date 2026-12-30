import { FormatQueryRepo } from './format-query.repo'
import { Inject, Injectable } from '@nestjs/common'

@Injectable()
export class FormatQueryService {
  constructor(@Inject(FormatQueryRepo) private readonly formatQueryRepo: FormatQueryRepo) {}

  async getFormatByEventId(eventId: string) {
    const format = await this.formatQueryRepo.getFormatByEventId(eventId)
    if (!format) return null
    const phases = await this.formatQueryRepo.getPhasesByFormatId(format.id)
    phases.forEach((phase: any) => {
      delete phase.schema.type
      delete phase.schema.alias
    })
    return {
      plans: phases
    }
  }
}
