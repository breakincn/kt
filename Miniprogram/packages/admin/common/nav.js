const session = require('../../../utils/session')

function guardTenantAdmin(page) {
  const current = session.getSession()
  if (!current) {
    wx.redirectTo({ url: '/pages/login/login' })
    return false
  }
  if (!session.isTenantAdmin(current.role)) {
    page.setData({
      loading: false,
      forbidden: true,
      errorText: '仅租户管理员可使用该页面（当前角色：' + session.roleLabel(current.role) + '）'
    })
    return false
  }
  return true
}

function backOr(path) {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    wx.navigateBack({ delta: 1 })
    return
  }
  wx.reLaunch({ url: path })
}

function errorText(err) {
  const message = (err && err.message) || '操作失败，请稍后重试'
  return String(message)
}

module.exports = {
  guardTenantAdmin,
  backOr,
  errorText
}
