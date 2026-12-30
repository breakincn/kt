export interface SnapshotBreaker {
  breakerId: string
  groupMemberId: string
  participantId: string
  name: string
  bibNo: string
  side: 'red' | 'blue' | 'solo'
  color: string
}

export interface BattleSnapshot {
  battleId: string
  matchId: string
  eventId: string
  eventName: string
  phaseId: string
  phaseName: string
  phaseType: string
  phaseAlias: string
  groupId: string
  battleType: 'solo' | 'versus'
  battleIndex: number
  roundId: string
  roundIndex: number
  breakers: SnapshotBreaker[]
  redBreakerId: string | null
  blueBreakerId: string | null
}
