const { STORAGE_KEYS } = require('./config')

const ROLE_LABELS = {
  admin: '系统管理员',
  tenantAdmin: '租户管理员',
  player: '选手',
  checkInOfficial: '检录员',
  callRoomOfficial: '叫号员',
  judge: '裁判',
  headJudge: '裁判长',
  chair: '主评审'
}

function getSession() {
  try {
    const saved = wx.getStorageSync(STORAGE_KEYS.session)
    if (saved && saved.accessToken) return saved
  } catch (e) {
    // ignore storage errors
  }
  return null
}

function saveSession(data) {
  const session = {
    userId: (data && data.userId) || '',
    role: (data && data.role) || '',
    accessToken: (data && data.accessToken) || '',
    tenantId: (data && data.tenantId) || '',
    account: (data && data.account) || ''
  }
  wx.setStorageSync(STORAGE_KEYS.session, session)
  return session
}

function updateSession(patch) {
  const current = getSession()
  if (!current) return null
  const next = Object.assign({}, current, patch || {})
  wx.setStorageSync(STORAGE_KEYS.session, next)
  return next
}

function clearSession() {
  try {
    wx.removeStorageSync(STORAGE_KEYS.session)
  } catch (e) {
    // ignore storage errors
  }
}

function isLoggedIn() {
  return !!getSession()
}

function roleLabel(role) {
  return ROLE_LABELS[role] || role || '未登录'
}

function isPlayer(role) {
  return role === 'player'
}

function isTenantAdmin(role) {
  return role === 'tenantAdmin'
}

function isJudge(role) {
  return role === 'judge'
}

function isReviewer(role) {
  return role === 'headJudge' || role === 'chair'
}

function isOfficiating(role) {
  return isJudge(role) || isReviewer(role)
}

module.exports = {
  ROLE_LABELS,
  getSession,
  saveSession,
  updateSession,
  clearSession,
  isLoggedIn,
  roleLabel,
  isPlayer,
  isTenantAdmin,
  isJudge,
  isReviewer,
  isOfficiating
}
