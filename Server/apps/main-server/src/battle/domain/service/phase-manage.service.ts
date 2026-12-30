import { Event } from '../../../manage/domain/model/event.entity'
import { PhaseTypeEnum } from '../../type/phase-type.enum'
import { GroupMember } from '../model/group/group-member.entity'
import { Participant } from '../model/participant.entity'
import { Format } from '../model/phase/format.entity'
import { Phase } from '../model/phase/phase.entity'
import { KnockoutInitializer } from './initializer/knockout.initializer'
import { QualificationInitializer } from './initializer/qualification.initializer'
import { RoundRobinInitializer } from './initializer/round-robin.initializer'
import { SelectionInitializer } from './initializer/selection.initializer'
import { Injectable } from '@nestjs/common'

@Injectable()
export class PhaseManageService {
  constructor() {}

  public async initialize(event: Event, format: Format, participants: Participant[], phase: Phase) {
    if (phase.isRunning()) return
    const prevPhase = format.prevPhase(phase)
    if (!prevPhase) {
      await this.initializePhase(this.sortByBibNo(participants), phase)
    } else {
      if (prevPhase.promoters.length === 0) throw new Error('Prev phase has no promoters')
      await this.initializePhase(this.escapeParticipants(prevPhase.promoters), phase)
    }
    event.setRunning()
    phase.setRunning()
  }

  private chooseInitializer(phase: Phase) {
    switch (phase.type.name) {
      case PhaseTypeEnum.SELECTION:
        return new SelectionInitializer()
      case PhaseTypeEnum.QUALIFICATION:
        return new QualificationInitializer()
      case PhaseTypeEnum.ROUND_ROBIN:
        return new RoundRobinInitializer()
      case PhaseTypeEnum.KNOCKOUT:
        return new KnockoutInitializer()
      default:
        throw new Error('No support phase type')
    }
  }

  private async initializePhase(participantsSet: Participant[][], phase: Phase) {
    const initializer = this.chooseInitializer(phase)
    await initializer.initializePhase(participantsSet, phase)
  }

  private sortByBibNo(participants: Participant[]) {
    return [participants.sort((a, b) => a.bibNo.content.localeCompare(b.bibNo.content))]
  }

  private escapeParticipants(groupMembersSet: GroupMember[][]) {
    return groupMembersSet.map((groupMembers) => {
      return groupMembers.map((groupMember) => {
        return groupMember.participant
      })
    })
  }
}
