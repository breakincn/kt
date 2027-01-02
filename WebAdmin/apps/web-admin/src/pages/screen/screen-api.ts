import { getApiHost } from '../../apis/api-host'
import type { BoardDisplayCategory, BoardDisplayKind, BoardDisplayParams } from '../../apis/client'

export type { BoardDisplayCategory, BoardDisplayKind, BoardDisplayParams }

export type ScreenState = {
  boardId: string
  boardName: string
  matchId: string
  arenaId: string
  category: BoardDisplayCategory
  kind: BoardDisplayKind
  params: BoardDisplayParams
  revision: number
  updatedAt: string | null
}

export type SnapshotBreaker = {
  breakerId: string
  groupMemberId: string
  participantId: string
  name: string
  bibNo: string
  side: 'red' | 'blue' | 'solo'
  color: string
}

export type BattleSnapshot = {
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

export type ExactNumber = { num: string; den: string }

export type AggregatedResult = {
  mode: string
  rows: { breakerId: string; score: number; exact: ExactNumber }[]
  versus?: {
    redBreakerId: string
    blueBreakerId: string
    redExact: ExactNumber
    blueExact: ExactNumber
    marginExact: ExactNumber
    outcome: 'red' | 'blue' | 'tie'
  }
  vote?: { counts: { breakerId: string; votes: number }[] }
  outcome: { winnerBreakerIds: string[]; tie: boolean }
}

export type ScreenVisual = {
  matchId: string
  matchName: string
  visual: string | null
  seasonId: string | null
  seasonName: string | null
  seasonLogo: string | null
  competitionStartFrom: string
  competitionEndAt: string
}

export type ScreenSection = {
  sectionId: string
  index: number
  cypher: number
  alias: string
  phaseId: string
  phaseName: string
  phaseType: string
  phaseAlias: string
  phaseStatus: string
  eventId: string
  eventName: string
}

export type ScreenUnit = {
  unitId: string
  index: number
  status: string
  expectedStartFrom: string | null
  expectedEndAt: string | null
  actualStartFrom: string | null
  actualEndAt: string | null
  arenaSchema: { name: string; referees: string[][] } | null
  sections: ScreenSection[]
}

export type ScreenReferee = { id: string; officialId: string; index: number; name: string; avatar: string }

export type ScreenTask = {
  id: string
  judgeName: string
  status: 'pending' | 'submitted' | 'absent'
  currentRevision: number
  isAbsent: boolean
}

export type ScreenLiveBattle = {
  publicationId: string
  battleId: string
  battleSnapshot: BattleSnapshot
  publicationStatus: string
  publishedAt: string | null
  referees: ScreenReferee[]
  tasks: ScreenTask[]
}

export type ScreenScoreSheet = {
  battleId: string
  version: number
  status: string
  resultJson: { ruleMode: string; aggregate: AggregatedResult; tieResolved: boolean }
  blockersJson: { code: string; message: string }[]
  confirmedAt: string
  lockedAt: string | null
  battleSnapshot: BattleSnapshot
}

export type ScreenRankingRow = {
  groupMemberId: string
  participantId: string | null
  name: string
  bibNo: string
  score: number
  exact: ExactNumber
  rank: number
}

export type ScreenRanking = {
  id: string
  phaseId: string
  groupId: string
  scopeKey: string
  version: number
  status: string
  rowsJson: ScreenRankingRow[]
  blockersJson: { code: string; message: string }[]
  confirmedAt: string
  lockedAt: string | null
}

export type ScreenContent = {
  boardId: string
  revision: number
  kind: BoardDisplayKind
  params: BoardDisplayParams
  data: unknown
}

// 公开接口不带登录态，刻意不复用后台的 axios 实例
function baseUrl() {
  const host = getApiHost()
  return host ? `${host}/api` : '/api'
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${baseUrl()}${path}`, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return (await response.json()) as T
}

export function fetchScreenState(matchId: string, code: string, signal?: AbortSignal) {
  const query = `matchId=${encodeURIComponent(matchId)}&code=${encodeURIComponent(code)}`
  return getJson<ScreenState>(`/v1/screens/state?${query}`, signal)
}

export function fetchScreenContent(matchId: string, code: string, signal?: AbortSignal) {
  const query = `matchId=${encodeURIComponent(matchId)}&code=${encodeURIComponent(code)}`
  return getJson<ScreenContent>(`/v1/screens/content?${query}`, signal)
}

export function getSocketUrl() {
  return getApiHost() || window.location.origin
}
