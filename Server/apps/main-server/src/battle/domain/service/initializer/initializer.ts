import { Participant } from '../../model/participant.entity'
import { Phase } from '../../model/phase/phase.entity'

export interface Initializer {
  initializePhase(participantsSet: Participant[][], phase: Phase): Promise<void>
}
