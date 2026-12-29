const DEFAULT_BASE_URL = 'https://abczhy.ngrok.pro/api'

// 微信云托管（Cloud Run）：环境 ID 与服务名称
const CLOUD_RUN = {
  env: 'prod-d2gwgztbm4482bb16',
  service: 'thunderbolt-server',
  // 服务端全局前缀为 api，callContainer 的 path 需以 /api 开头
  apiPrefix: '/api'
}

const TRANSPORT_CLOUD_RUN = 'cloudrun'
const TRANSPORT_HTTP = 'http'

const STORAGE_KEYS = {
  baseUrl: 'tb_base_url',
  session: 'tb_session',
  transport: 'tb_transport',
  cloudService: 'tb_cloud_service'
}

function normalizeBaseUrl(input) {
  let url = String(input || '').trim()
  if (!url) return ''
  if (!/^https?:\/\//i.test(url)) {
    url = 'https://' + url
  }
  url = url.replace(/\/+$/, '')
  if (!/\/api$/i.test(url)) {
    url = url + '/api'
  }
  return url
}

function getBaseUrl() {
  try {
    const saved = wx.getStorageSync(STORAGE_KEYS.baseUrl)
    if (saved) return saved
  } catch (e) {
    // ignore storage errors
  }
  return DEFAULT_BASE_URL
}

function setBaseUrl(input) {
  const url = normalizeBaseUrl(input)
  if (!url) return ''
  wx.setStorageSync(STORAGE_KEYS.baseUrl, url)
  return url
}

function getTransport() {
  try {
    const saved = wx.getStorageSync(STORAGE_KEYS.transport)
    if (saved === TRANSPORT_HTTP || saved === TRANSPORT_CLOUD_RUN) return saved
  } catch (e) {
    // ignore storage errors
  }
  return TRANSPORT_CLOUD_RUN
}

function setTransport(mode) {
  if (mode !== TRANSPORT_HTTP && mode !== TRANSPORT_CLOUD_RUN) return getTransport()
  wx.setStorageSync(STORAGE_KEYS.transport, mode)
  return mode
}

function getCloudEnv() {
  return CLOUD_RUN.env
}

function getCloudService() {
  try {
    const saved = wx.getStorageSync(STORAGE_KEYS.cloudService)
    if (saved) return saved
  } catch (e) {
    // ignore storage errors
  }
  return CLOUD_RUN.service
}

function setCloudService(input) {
  const name = String(input || '').trim()
  if (!name) return ''
  if (!/^[a-z][a-z0-9-]{0,19}$/.test(name)) return ''
  wx.setStorageSync(STORAGE_KEYS.cloudService, name)
  return name
}

// 仅开发版/体验版展示云托管调试信息，正式版隐藏
function isDevOrTrial() {
  try {
    const info = wx.getAccountInfoSync()
    const envVersion = info && info.miniProgram && info.miniProgram.envVersion
    return envVersion === 'develop' || envVersion === 'trial'
  } catch (e) {
    return false
  }
}

module.exports = {
  DEFAULT_BASE_URL,
  CLOUD_RUN,
  TRANSPORT_CLOUD_RUN,
  TRANSPORT_HTTP,
  STORAGE_KEYS,
  getBaseUrl,
  setBaseUrl,
  normalizeBaseUrl,
  getTransport,
  setTransport,
  getCloudEnv,
  getCloudService,
  setCloudService,
  isDevOrTrial
}
