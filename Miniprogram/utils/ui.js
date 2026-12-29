const session = require('./session')
const format = require('./format')

function toast(title, icon) {
  const text = String(title || '').slice(0, 40)
  let safeIcon = icon || 'none'
  if (safeIcon === 'success' && text.length > 7) {
    safeIcon = 'none'
  }
  wx.showToast({ title: text || '操作失败', icon: safeIcon, duration: 2400 })
}

function showError(err) {
  const raw = (err && err.message) || ''
  const message = format.mapServerMessage(raw || '操作失败，请稍后重试')
  toast(message)
  if (err && err.needLogin) {
    setTimeout(function () {
      wx.reLaunch({ url: '/pages/login/login' })
    }, 600)
  }
}

function confirm(content, title) {
  return new Promise(function (resolve) {
    wx.showModal({
      title: title || '提示',
      content: content,
      confirmText: '确定',
      cancelText: '取消',
      success: function (res) {
        resolve(!!res.confirm)
      },
      fail: function () {
        resolve(false)
      }
    })
  })
}

function loading(title) {
  wx.showLoading({ title: title || '加载中', mask: true })
}

function hideLoading() {
  wx.hideLoading()
}

function requireLogin() {
  if (session.isLoggedIn()) return true
  wx.navigateTo({ url: '/pages/login/login' })
  return false
}

module.exports = {
  toast,
  showError,
  confirm,
  loading,
  hideLoading,
  requireLogin
}
