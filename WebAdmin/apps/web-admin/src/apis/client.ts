import Axios from 'axios'
import type { AxiosError, InternalAxiosRequestConfig } from 'axios'
import { getApiBaseUrl } from './api-host'

export type SignInResult = {
  userId: string
  role: string
  accessToken: string
  tenantId?: string | null
}

export type Season = {
  id: string
  name: string
  logo?: string | null
  visual?: string | null
  // 线上服务返回 visual/logo，仓库源码的表结构叫 visualPath/logoPath，两种都兼容
  logoPath?: string | null
  visualPath?: string | null
  createdAt?: string | null
}

export type MatchLocation = {
  address?: string | null
  coordinate?: { latitude: number; longitude: number } | null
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
  season?: { id: string; name: string } | null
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
}

export type MatchCoordinate = { latitude: number; longitude: number }

export type CreateMatchPayload = {
  name: string
  visual: string | null
  competitionStartFrom: string
  competitionEndAt: string
  // 编辑时必须把原有经纬度带回去，否则会被清空
  location: { coordinate: MatchCoordinate | null; address: string } | null
  seasonId: string | null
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
  if (status === 403) return '当前账号没有该操作权限（需要租户管理员）'
  if (status === 404) return '接口不存在，请确认后端地址与服务版本'
  return error.message || '请求失败，请稍后重试'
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
    const data = error.response?.data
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
  getSeasons(params: { perPage: number; currentPage: number; name?: string }) {
    return request<Paginated<Season>>(client.get('/v1/seasons', { params }))
  },
  createSeason(payload: CreateSeasonPayload) {
    return request<void>(client.post('/v1/seasons', payload))
  },
  getMatches(params: { perPage: number; currentPage: number; name?: string; seasonId?: string }) {
    return request<Paginated<Match>>(client.get('/v1/matches', { params }))
  },
  createMatch(payload: CreateMatchPayload) {
    return request<void>(client.post('/v1/matches', payload))
  },
  updateSeason(seasonId: string, payload: CreateSeasonPayload) {
    return request<void>(client.put(`/v1/seasons/${encodeURIComponent(seasonId)}`, payload))
  },
  updateMatch(matchId: string, payload: CreateMatchPayload) {
    return request<void>(client.put(`/v1/matches/${encodeURIComponent(matchId)}`, payload))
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
  }
}
