import Axios from 'axios'
import type { AxiosError, InternalAxiosRequestConfig } from 'axios'
import { getApiBaseUrl } from './api-host'

export type SignInResult = {
  userId: string
  role: string
  accessToken: string
  tenantId?: string | null
  isOwner?: boolean
  subRole?: string | null
  permissions?: string[]
}

export type AccountInfo = {
  username: string
  isOwner: boolean
  subRole: string | null
  permissions: string[]
}

/* ------------------------------ 子账号与权限 ------------------------------ */

export type SubRoleOption = {
  subRole: string
  permissions: string[]
}

export type SubAccount = {
  userId: string
  username: string | null
  nickname: string | null
  isOwner?: boolean
  subRole: string | null
  status: 'active' | 'disabled'
  createdAt: string
}

/* ------------------------------ 操作审计 ------------------------------ */

export type AuditLogItem = {
  id: string
  actorUserId: string
  actorUsername: string | null
  actorNickname: string | null
  actorSubRole: string | null
  action: string
  entityType: string | null
  entityId: string | null
  method: string
  path: string
  statusCode: number
  payloadJson: Record<string, unknown> | null
  ip: string | null
  createdAt: string
}

export type Season = {
  id: string
  name: string
  logo?: string | null
  visual?: string | null
  // 线上服务返回 visual/logo，仓库源码的表结构叫 visualPath/logoPath，两种都兼容
  logoPath?: string | null
  visualPath?: string | null
  startFrom?: string | null
  endAt?: string | null
  createdAt?: string | null
}

export type MatchLocation = {
  address?: string | null
  coordinate?: { latitude: number; longitude: number } | null
  // 结构化地址（新数据才有；旧数据只有 address）
  province?: string | null
  city?: string | null
  district?: string | null
  detail?: string | null
} | null

export type Match = {
  id: string
  name: string
  visual?: string | null
  visualPath?: string | null
  status?: string | null
  competitionStartFrom?: string | null
  competitionEndAt?: string | null
  location?: MatchLocation
  season?: { id: string; name: string; visual?: string | null } | null
}

export type Pagination = {
  total?: number
  currentPage?: number
  lastPage?: number
  perPage?: number
}

export type Paginated<T> = {
  data?: T[]
  pagination?: Pagination
}

/**
 * 服务端对 logo / visual / seasonId 用的是 @IsNullable()（仅 null 放行，undefined 会校验失败），
 * 因此这些字段必须显式传 null，不能省略。
 */
export type CreateSeasonPayload = {
  name: string
  logo: string | null
  visual: string | null
  startFrom: string
  endAt: string
}

export type MatchCoordinate = { latitude: number; longitude: number }

export type MatchLocationPayload = {
  coordinate: MatchCoordinate | null
  address: string
  // 结构化地址：选了省市区时随地址一起提交，服务端按省市区 + 详细地址重新拼出 address
  province?: string
  city?: string
  district?: string
  detail?: string
}

export type CreateMatchPayload = {
  name: string
  visual: string | null
  competitionStartFrom: string
  competitionEndAt: string
  // 编辑时必须把原有经纬度带回去，否则会被清空
  location: MatchLocationPayload | null
  seasonId: string | null
}

/* ------------------------------ 赛事项目 event ------------------------------ */

export type EventType = 'single' | 'crew'
export type DanceStyle = 'breaking' | 'popping' | 'locking' | 'routing'
export type EventStatus = 'new' | 'running' | 'finished'

export type BibNoSpec = {
  prefix: string | null
  suffix: string | null
  startNo: number
  endNo: number
}

export type MatchEvent = {
  id: string
  name: string
  status?: EventStatus | string | null
  type: EventType | string
  style: DanceStyle | string
  // 列表接口历史字段名是 bibNo，详情接口是 bibNoSpec，两者都兼容
  bibNo?: BibNoSpec | null
  bibNoSpec?: BibNoSpec | null
  matchId?: string
}

export type SaveEventPayload = {
  name: string
  type: EventType
  style: DanceStyle
  bibNoSpec: BibNoSpec
}

/* ------------------------------ 介绍 introduction ------------------------------ */

export type Introduction = { content: string | null }

/* ------------------------------ 官员 officials ------------------------------ */

export type OfficialFunctionType =
  | 'dj'
  | 'mc'
  | 'judge'
  | 'headJudge'
  | 'chair'
  | 'callRoomOfficial'
  | 'checkInOfficial'

export type Official = {
  id: string
  name: string
  type: OfficialFunctionType | string
  country: string
  title?: string | null
  avatar?: string | null
}

export type SaveOfficialPayload = {
  name: string
  title: string | null
  country: string
  functionType: OfficialFunctionType
  avatar: string | null
}

/* ------------------------------ 瞬间 moments ------------------------------ */

export type Moment = {
  id: string
  fullUrl: string
  description?: string | null
  createdAt?: string | null
}

/* ------------------------------ 报名活动 activities ------------------------------ */

export type Gender = 'male' | 'female'
export type InputField = 'realName' | 'phone' | 'idCardNumber' | 'emergency'
export type UploadField = 'idCard' | 'insurance'
export type PaymentType = 'free' | 'custom'

export type ActivityRequirement = {
  birthdayRequirement: { startFrom: string | null; endAt: string | null } | null
  teamMemberAmountRequirement: { min: number; max: number } | null
  genderRequirement: Gender | null
}

export type Activity = {
  id: string
  maxNumOfApps: number
  requirement: ActivityRequirement
  registrationDateSpan: { startFrom: string; endAt: string }
  checkInDateSpan: { startFrom: string | null; endAt: string | null } | null
  inputFields: InputField[]
  uploadFields: UploadField[]
  payment: { paymentType: PaymentType; fee: number | null }
  remark?: string | null
  eventId?: string
  event?: { id: string; name: string; style?: string; type?: string } | null
}

export type SaveActivityPayload = {
  eventId: string
  maxNumOfApps: number
  requirement: ActivityRequirement
  registrationDateSpan: { startFrom: string; endAt: string }
  checkInDateSpan: { startFrom: string; endAt: string } | null
  inputFields: InputField[]
  uploadFields: UploadField[]
  payment: { paymentType: PaymentType; fee: number | null }
  remark: string | null
}

/* ------------------------------ 报名申请 applications ------------------------------ */

export type ApplicationState = 'pending' | 'approved' | 'rejected' | 'noShow' | 'checkedIn'

export type ApplicationProfile = {
  athleteId?: string
  name?: string
  phone?: string
  idCard?: string | null
  emergency?: string | null
  idCardPhoto?: string[] | null
  insurance?: string[] | null
  athlete?: {
    nickname?: string | null
    athleteId?: string
    clubName?: string | null
    country?: string | null
    artPhoto?: string | null
  } | null
}

export type Application = {
  id: string
  activityId?: string
  type?: string
  name?: string
  phone?: string
  state: ApplicationState | string
  bibNo?: string | null
  createdAt?: string | null
  updatedAt?: string | null
  profile?: ApplicationProfile[]
}

/* ------------------------------ 赛制 / 评分 / 场地 / 屏幕 / 赛程 ------------------------------ */

export type GradeType = 'percentage' | 'vote'

export type GradeDimension = { name: string; value: number }

export type GradeSchema = {
  id: string
  name: string
  type: GradeType | string
  dimensions: GradeDimension[]
}

export type SaveGradeSchemaPayload = {
  name: string
  type: GradeType
  dimensions: GradeDimension[]
}

export type PhaseType =
  | 'selection'
  | 'qualification'
  | 'roundRobin'
  | 'knockout'
  | 'sevenToSmoke'
  | 'countryBattle'
  | 'soloStandings'

export type PhaseAlias =
  | 'selection'
  | 'qualification'
  | 'roundRobin'
  | 'golden'
  | 'bronze'
  | 'semiFinal'
  | 'quarterFinal'
  | 'top16'
  | 'top32'
  | 'top64'

export type FormatPlanSchema = {
  promotion?: number
  onFloor?: number
  rounds?: number
  steps?: { rounds: number }[]
  grade: { type: GradeType | string; dimensions: GradeDimension[] }
}

export type FormatPlan = {
  id: string | null
  name: string
  type: PhaseType | string
  schema: FormatPlanSchema
}

export type ArenaSchemaItem = {
  id: string
  name: string
  matchId?: string
  referees: string[][]
}

export type BoardDisplayCategory = 'live' | 'general'
export type BoardDisplayKind = 'standby' | 'welcome' | 'runningOrder' | 'liveBattle' | 'scoreSheet' | 'ranking'

export type BoardDisplayParams = {
  welcomeIndex?: number
  phaseId?: string
  groupId?: string
  battleId?: string
}

export type BoardDisplay = {
  category: BoardDisplayCategory
  kind: BoardDisplayKind
  params: BoardDisplayParams
  revision: number
}

export type Board = { id: string; name: string; code: string; display: BoardDisplay | null }

export type AvailableSection = {
  phaseId: string
  phaseName: string
  PhaseType: PhaseType | string
  alias: PhaseAlias | string
}

export type AvailableSectionsOfEvent = {
  eventId: string
  eventName: string
  sections: AvailableSection[][]
}

export type ScheduleSection = {
  id: string
  phaseId: string
  alias: PhaseAlias | string
  cypher: number
}

export type ScheduleUnit = {
  id: string
  index: number
  status: string
  expectedStartFrom?: string | null
  expectedEndAt?: string | null
  actualStartFrom?: string | null
  actualEndAt?: string | null
  sections: ScheduleSection[]
  arenaSchema: { name: string; referees: string[][] } | null
}

export type SaveSchedulePlan = {
  id: string | null
  expectedStartFrom: string | null
  expectedEndAt: string | null
  sections: { id: string | null; phaseId: string; alias: PhaseAlias | string; cypher: number }[]
  arenaSchema: { name: string; referees: string[][] } | null
}

export type Participant = {
  id: string
  name: string
  bibNo: string
  isExempt?: boolean
  type?: string
  athletes?: { nickname?: string | null; artPhoto?: string | null }[]
}

export class ApiError extends Error {
  status: number

  businessCode: string

  constructor(message: string, status: number, businessCode = '') {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.businessCode = businessCode
  }
}

/** 令牌失效时由 UserProvider 监听并退回登录页 */
export const UNAUTHORIZED_EVENT = 'api:unauthorized'

// 令牌相关业务码：请求头缺令牌 / 令牌不在缓存 / 令牌解析失败
// 注意服务端对「缺令牌」返回的是 404，对「令牌失效」返回 403，都不是 401
const TOKEN_ERROR_CODES = new Set(['000_001_001_003', '000_001_001_004', '000_001_001_005'])

function readAccessToken(): string {
  try {
    const raw = localStorage.getItem('user')
    if (!raw) return ''
    const parsed = JSON.parse(raw) as { accessToken?: string }
    return parsed?.accessToken || ''
  } catch {
    return ''
  }
}

function readBusinessCode(data: unknown): string {
  if (data && typeof data === 'object') {
    const code = (data as { businessCode?: unknown }).businessCode
    if (typeof code === 'string') return code
  }
  return ''
}

function pickMessage(data: unknown): string {
  if (data && typeof data === 'object') {
    const message = (data as { message?: unknown }).message
    if (Array.isArray(message)) return message.filter(Boolean).join('；')
    if (typeof message === 'string') return message
  }
  if (typeof data === 'string' && data && data.length <= 200) return data
  return ''
}

function fallbackMessage(status: number, error: AxiosError<unknown>): string {
  if (status === 0 && error.code === 'ECONNABORTED') {
    return '请求超时：服务端处理时间过长，请稍后重试'
  }
  if (status === 0) {
    return '无法连接后端服务：请确认「后端地址」正确、云托管已开启公网访问，且服务端允许跨域'
  }
  if (status === 401) return '账号或密码不正确'
  if (status === 403) return '当前账号没有该操作权限'
  if (status === 404) return '接口不存在，请确认后端地址与服务版本'
  return error.message || '请求失败，请稍后重试'
}

/** responseType 为 blob 时错误体也是 Blob，需还原成 JSON 才能拿到业务码与提示 */
async function readErrorBody(data: unknown): Promise<unknown> {
  if (!(data instanceof Blob)) return data
  try {
    return JSON.parse(await data.text())
  } catch {
    return undefined
  }
}

const client = Axios.create({ timeout: 30000 })

client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  // 后端地址可在登录页修改，因此每次请求都重新读取
  config.baseURL = getApiBaseUrl()
  // 服务端 i18n 默认英文，带上语言头才能拿到中文错误提示
  config.headers.set('Accept-Language', 'zh')
  const token = readAccessToken()
  if (token) config.headers.set('Authorization', 'Bearer ' + token)
  return config
})

client.interceptors.response.use(
  (response) => response.data,
  (error: AxiosError<unknown>) => {
    const status = error.response?.status || 0
    return readErrorBody(error.response?.data).then((data) => {
      const businessCode = readBusinessCode(data)
      const isSignIn = String(error.config?.url || '').includes('sign-in')
      const isTokenError = TOKEN_ERROR_CODES.has(businessCode)

      // 令牌失效（含 403/404 两种状态码）时清掉本地登录态，路由会自动退回登录页
      if (isTokenError && !isSignIn) {
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
        return Promise.reject(new ApiError('登录已过期，请重新登录', status, businessCode))
      }

      let message = pickMessage(data)
      // 角色守卫拒绝时服务端只返回 "Forbidden"，换成可读提示
      if (!message || (status === 403 && message.toLowerCase() === 'forbidden')) {
        message = fallbackMessage(status, error)
      }
      return Promise.reject(new ApiError(message, status, businessCode))
    })
  }
)

// 响应拦截器已把 AxiosResponse 换成 data，这里补回类型
function request<T>(promise: Promise<unknown>): Promise<T> {
  return promise as Promise<T>
}

export const api = {
  signIn(account: string, password: string) {
    return request<SignInResult>(client.post('/sign-in', { account, password }))
  },

  getAccount() {
    return request<AccountInfo>(client.get('/account'))
  },

  /* ------------------------------ 子账号与权限 ------------------------------ */

  getSubRoles() {
    return request<SubRoleOption[]>(client.get('/v1/tenant/sub-roles'))
  },

  getSubAccounts() {
    return request<SubAccount[]>(client.get('/v1/tenant/sub-accounts'))
  },

  createSubAccount(payload: { username: string; password: string; nickname: string; subRole: string }) {
    return request<void>(client.post('/v1/tenant/sub-accounts', payload))
  },

  changeSubRole(userId: string, subRole: string) {
    return request<void>(client.patch(`/v1/tenant/sub-accounts/${encodeURIComponent(userId)}`, { subRole }))
  },

  changeSubAccountStatus(userId: string, status: 'active' | 'disabled') {
    return request<void>(
      client.patch(`/v1/tenant/sub-accounts/${encodeURIComponent(userId)}/status`, { status })
    )
  },

  resetSubAccountPassword(userId: string, newPassword: string) {
    return request<void>(
      client.post(`/v1/tenant/sub-accounts/${encodeURIComponent(userId)}/reset-password`, { newPassword })
    )
  },

  /* ------------------------------ 操作审计 ------------------------------ */

  getAuditLogs(params: {
    perPage: number
    currentPage: number
    actorUserId?: string
    action?: string
    startFrom?: string
    endAt?: string
  }) {
    return request<Paginated<AuditLogItem>>(client.get('/v1/audit-logs', { params }))
  },

  /* ------------------------------ 赛季 ------------------------------ */

  getSeasons(params: { perPage: number; currentPage: number; name?: string }) {
    return request<Paginated<Season>>(client.get('/v1/seasons', { params }))
  },
  getSeason(seasonId: string) {
    return request<Season | null>(client.get(`/v1/seasons/${encodeURIComponent(seasonId)}`))
  },
  createSeason(payload: CreateSeasonPayload) {
    return request<void>(client.post('/v1/seasons', payload))
  },
  updateSeason(seasonId: string, payload: CreateSeasonPayload) {
    return request<void>(client.put(`/v1/seasons/${encodeURIComponent(seasonId)}`, payload))
  },
  deleteSeason(seasonId: string) {
    return request<void>(client.delete(`/v1/seasons/${encodeURIComponent(seasonId)}`))
  },
  getSeasonIntroduction(seasonId: string) {
    return request<Introduction>(client.get(`/v1/seasons/${encodeURIComponent(seasonId)}/introduction`))
  },
  saveSeasonIntroduction(seasonId: string, content: string) {
    return request<void>(client.post(`/v1/seasons/${encodeURIComponent(seasonId)}/introduction`, { content }))
  },

  /* ------------------------------ 赛事 ------------------------------ */

  getMatches(params: { perPage: number; currentPage: number; name?: string; seasonId?: string }) {
    return request<Paginated<Match>>(client.get('/v1/matches', { params }))
  },
  createMatch(payload: CreateMatchPayload) {
    return request<void>(client.post('/v1/matches', payload))
  },
  updateMatch(matchId: string, payload: CreateMatchPayload) {
    return request<void>(client.put(`/v1/matches/${encodeURIComponent(matchId)}`, payload))
  },
  updateMatchVisual(matchId: string, visual: string | null) {
    return request<void>(client.patch(`/v1/matches/${encodeURIComponent(matchId)}/visual`, { visual }))
  },
  deleteMatch(matchId: string) {
    return request<void>(client.delete(`/v1/matches/${encodeURIComponent(matchId)}`))
  },
  getMatchIntroduction(matchId: string) {
    return request<Introduction>(client.get(`/v1/matches/${encodeURIComponent(matchId)}/introduction`))
  },
  saveMatchIntroduction(matchId: string, content: string) {
    return request<void>(client.post(`/v1/matches/${encodeURIComponent(matchId)}/introduction`, { content }))
  },

  /* ------------------------------ 赛事项目 ------------------------------ */

  getEvents(matchId: string) {
    return request<MatchEvent[]>(client.get(`/v1/matches/${encodeURIComponent(matchId)}/events`))
  },
  getEvent(eventId: string) {
    return request<MatchEvent | null>(client.get(`/v1/events/${encodeURIComponent(eventId)}`))
  },
  createEvent(matchId: string, payload: SaveEventPayload) {
    return request<void>(client.post(`/v1/matches/${encodeURIComponent(matchId)}/events`, payload))
  },
  updateEvent(eventId: string, payload: SaveEventPayload) {
    return request<void>(client.put(`/v1/events/${encodeURIComponent(eventId)}`, payload))
  },
  deleteEvent(eventId: string) {
    return request<void>(client.delete(`/v1/events/${encodeURIComponent(eventId)}`))
  },
  getParticipants(eventId: string) {
    return request<Participant[]>(client.get(`/v1/events/${encodeURIComponent(eventId)}/participants`))
  },

  /* ------------------------------ 官员 ------------------------------ */

  /** 服务端按职能分组返回：{ judge: [...], dj: [...] } */
  getOfficials(matchId: string) {
    return request<Record<string, Official[]>>(
      client.get(`/v1/matches/${encodeURIComponent(matchId)}/officials`)
    )
  },
  createOfficial(matchId: string, payload: SaveOfficialPayload) {
    return request<void>(client.post(`/v1/matches/${encodeURIComponent(matchId)}/officials`, payload))
  },
  updateOfficial(officialId: string, payload: SaveOfficialPayload) {
    return request<void>(client.put(`/v1/officials/${encodeURIComponent(officialId)}`, payload))
  },
  deleteOfficial(officialId: string) {
    return request<void>(client.delete(`/v1/officials/${encodeURIComponent(officialId)}`))
  },
  getOfficialIntroduction(officialId: string) {
    return request<Introduction>(client.get(`/v1/officials/${encodeURIComponent(officialId)}/introduction`))
  },
  saveOfficialIntroduction(officialId: string, content: string) {
    return request<void>(client.post(`/v1/officials/${encodeURIComponent(officialId)}/introduction`, { content }))
  },

  /* ------------------------------ 瞬间 ------------------------------ */

  getMoments(matchId: string, params: { perPage: number; currentPage: number }) {
    return request<Paginated<Moment>>(client.get(`/v1/matches/${encodeURIComponent(matchId)}/moments`, { params }))
  },
  createMoments(matchId: string, moments: { momentUrl: string; description: string }[]) {
    return request<void>(client.post(`/v1/matches/${encodeURIComponent(matchId)}/moments`, { moments }))
  },
  deleteMoments(momentIds: string[]) {
    return request<void>(client.delete('/v1/moments', { data: { momentIds } }))
  },
  updateMomentDescription(momentId: string, description: string | null) {
    return request<void>(client.patch(`/v1/moments/${encodeURIComponent(momentId)}`, { description }))
  },

  /* ------------------------------ 报名活动 ------------------------------ */

  getActivities(matchId: string) {
    return request<Activity[]>(client.get(`/v1/match/${encodeURIComponent(matchId)}/activities`))
  },
  getActivity(activityId: string) {
    return request<Activity>(client.get(`/v1/activities/${encodeURIComponent(activityId)}`))
  },
  createActivity(payload: SaveActivityPayload) {
    return request<void>(client.post('/v1/activities', payload))
  },
  updateActivity(activityId: string, payload: SaveActivityPayload) {
    return request<void>(client.patch(`/v1/activities/${encodeURIComponent(activityId)}`, payload))
  },

  /* ------------------------------ 报名申请 ------------------------------ */

  getApplications(activityId: string) {
    return request<Application[]>(client.get(`/v1/activities/${encodeURIComponent(activityId)}/applications`))
  },
  getApplication(applicationId: string) {
    return request<Application>(client.get(`/v1/applications/${encodeURIComponent(applicationId)}`))
  },
  approveApplication(applicationId: string) {
    return request<void>(client.post(`/v1/applications/${encodeURIComponent(applicationId)}/approve`))
  },
  rejectApplication(applicationId: string) {
    return request<void>(client.post(`/v1/applications/${encodeURIComponent(applicationId)}/reject`))
  },
  checkInApplication(applicationId: string) {
    return request<void>(client.post(`/v1/applications/${encodeURIComponent(applicationId)}/check-in`))
  },

  /* ------------------------------ 赛制 ------------------------------ */

  getFormat(eventId: string) {
    return request<{ plans: FormatPlan[] } | null>(client.get(`/v1/events/${encodeURIComponent(eventId)}/formats`))
  },
  saveFormat(eventId: string, plans: FormatPlan[]) {
    return request<void>(client.post(`/v1/events/${encodeURIComponent(eventId)}/formats`, { plans }))
  },

  /* ------------------------------ 评分标准 ------------------------------ */

  getGradeSchemas() {
    return request<GradeSchema[]>(client.get('/v1/grade-schemas'))
  },
  createGradeSchema(payload: SaveGradeSchemaPayload) {
    return request<void>(client.post('/v1/grade-schemas', payload))
  },
  /** 服务端把「修改」挂在 POST /grade-schemas/:id 上 */
  updateGradeSchema(gradeSchemaId: string, payload: SaveGradeSchemaPayload) {
    return request<void>(client.post(`/v1/grade-schemas/${encodeURIComponent(gradeSchemaId)}`, payload))
  },
  deleteGradeSchema(gradeSchemaId: string) {
    return request<void>(client.delete(`/v1/grade-schemas/${encodeURIComponent(gradeSchemaId)}`))
  },

  /* ------------------------------ 屏幕配置方案 ------------------------------ */

  getArenaSchemas(matchId: string) {
    return request<ArenaSchemaItem[]>(client.get(`/v1/matches/${encodeURIComponent(matchId)}/arena-schemas`))
  },
  createArenaSchema(matchId: string, payload: { name: string; referees: string[][] }) {
    return request<void>(client.post(`/v1/matches/${encodeURIComponent(matchId)}/arena-schemas`, payload))
  },
  updateArenaSchema(matchId: string, arenaSchemaId: string, payload: { name: string; referees: string[][] }) {
    return request<void>(
      client.patch(
        `/v1/matches/${encodeURIComponent(matchId)}/arena-schemas/${encodeURIComponent(arenaSchemaId)}`,
        payload
      )
    )
  },
  deleteArenaSchema(matchId: string, arenaSchemaId: string) {
    return request<void>(
      client.delete(
        `/v1/matches/${encodeURIComponent(matchId)}/arena-schemas/${encodeURIComponent(arenaSchemaId)}`
      )
    )
  },

  /* ------------------------------ 屏幕 ------------------------------ */

  getBoards(matchId: string) {
    return request<Board[]>(client.get(`/v1/matches/${encodeURIComponent(matchId)}/boards`))
  },
  createBoard(matchId: string, name: string) {
    return request<void>(client.post(`/v1/matches/${encodeURIComponent(matchId)}/boards`, { name }))
  },
  updateBoard(matchId: string, boardId: string, name: string) {
    return request<void>(
      client.patch(`/v1/matches/${encodeURIComponent(matchId)}/boards/${encodeURIComponent(boardId)}`, { name })
    )
  },
  deleteBoard(matchId: string, boardId: string) {
    return request<void>(
      client.delete(`/v1/matches/${encodeURIComponent(matchId)}/boards/${encodeURIComponent(boardId)}`)
    )
  },
  setBoardDisplay(
    matchId: string,
    boardId: string,
    body: { category: BoardDisplayCategory; kind: BoardDisplayKind; params: BoardDisplayParams }
  ) {
    return request<BoardDisplay>(
      client.put(
        `/v1/matches/${encodeURIComponent(matchId)}/boards/${encodeURIComponent(boardId)}/display`,
        body
      )
    )
  },

  /* ------------------------------ 赛程 ------------------------------ */

  getAvailableSections(matchId: string) {
    return request<AvailableSectionsOfEvent[]>(
      client.get(`/v1/matches/${encodeURIComponent(matchId)}/available-sections`)
    )
  },
  getSchedule(matchId: string) {
    return request<ScheduleUnit[] | null>(client.get(`/v1/matches/${encodeURIComponent(matchId)}/schedules`))
  },
  saveSchedule(matchId: string, plans: SaveSchedulePlan[]) {
    return request<void>(client.post(`/v1/matches/${encodeURIComponent(matchId)}/schedules`, { plans }))
  },
  generateUnitBattles(matchId: string, unitId: string) {
    return request<{ unitId: string; phases: { phaseId: string; name: string; status: string; battleCount: number }[] }>(
      client.post(
        `/v1/matches/${encodeURIComponent(matchId)}/schedules/units/${encodeURIComponent(unitId)}/generate`
      )
    )
  },

  /**
   * 上传图片到云托管对象存储，返回可直接访问的链接。
   * 不显式设置 Content-Type，让 axios/浏览器自动带 multipart boundary。
   * 上传要经过「取临时密钥 → 取元数据 → 写存储 → 可读性自检」，单独放宽超时。
   */
  uploadImage(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    return request<{ url: string; key: string }>(client.post('/v1/uploads/images', formData, { timeout: 60000 }))
  },

  /**
   * 通过服务端代理读取图片字节。
   * 对象存储域名不返回 CORS 头，浏览器无法直接读像素，裁剪前必须走这里。
   */
  fetchImageBlob(url: string) {
    return request<Blob>(client.get('/v1/uploads/images/proxy', { params: { url }, responseType: 'blob' }))
  }
}
